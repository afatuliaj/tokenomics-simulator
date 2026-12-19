"""
FastAPI endpoint for the tokenomics simulator.

Build frontend first. Run locally: uvicorn api:app --port 8001
Test: POST http://localhost:8001/api/simulate
"""

from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from engine.models import Allocation, LiquidityInjection, SimulationInput
from engine.simulator import run_simulation

app = FastAPI(title="Simplicity Group Tokenomics Simulator", docs_url=None, redoc_url=None, openapi_url=None)

class AllocationRequest(BaseModel):
    name: str = Field(max_length=200)
    percent: float = Field(ge=0, le=100)
    tge_unlock: float = Field(ge=0, le=100, default=0.0)
    cliff_months: int = Field(ge=0, le=60, default=0)
    vesting_months: int = Field(ge=0, le=60, default=0)
    is_sell_pressure: bool = True


class LiquidityInjectionRequest(BaseModel):
    month: int = Field(ge=1, le=24)
    tokens_added: float = Field(ge=0)
    usdc_added: float = Field(ge=0)
    usdc_added_green: float = Field(ge=0, default=0.0)
    usdc_added_red: float = Field(ge=0, default=0.0)


class SimulationRequest(BaseModel):
    total_supply: int = Field(gt=0)
    listing_price: float = Field(gt=0)
    allocations: list[AllocationRequest] = Field(min_length=1, max_length=100)
    liquidity_allocation_percent: float = Field(gt=0, le=100)
    monthly_buyers: int = Field(ge=0)
    avg_spend_per_buyer: float = Field(ge=0)
    user_growth_rate: float = Field(ge=0, le=1.0, default=0.075)
    simulation_months: int = Field(ge=1, le=24, default=24)
    launch_buy_pressure_usd: float = Field(ge=0, default=0.0)
    team_buy_month_1: float = Field(ge=0, default=0.0)
    team_buy_month_2: float = Field(ge=0, default=0.0)
    team_buy_month_3: float = Field(ge=0, default=0.0)
    liquidity_injections: list[LiquidityInjectionRequest] = Field(default_factory=list, max_length=2)


class ScenarioBandResponse(BaseModel):
    price: float
    upper: float
    lower: float


class DayDataResponse(BaseModel):
    day: int
    month: float
    green: ScenarioBandResponse
    yellow: ScenarioBandResponse
    red: ScenarioBandResponse
    tokens_unlocked: float
    buy_pressure_usd: float
    circulating_supply: float
    supply_investors: float
    supply_team_treasury: float
    supply_ecosystem: float
    supply_other: float


class ScenarioSummaryResponse(BaseModel):
    name: str
    color: str
    sell_through_rate: float
    final_price: float
    max_drawdown_pct: float
    worst_drawdown_month: float
    final_price_upper: float
    final_price_lower: float


class SimulationResponse(BaseModel):
    listing_price: float
    fdv: float
    k: float
    initial_pool_x: float
    initial_pool_y: float
    daily_data: list[DayDataResponse]
    scenarios: list[ScenarioSummaryResponse]
    total_buy_pressure_usd: float
    total_sell_pressure_tokens: float


@app.post("/api/simulate", response_model=SimulationResponse)
def simulate(req: SimulationRequest):
    total_alloc = sum(a.percent for a in req.allocations)
    if abs(total_alloc - 100.0) > 0.1:
        raise HTTPException(
            status_code=422,
            detail=f"Allocations sum to {total_alloc:.1f}%, must equal 100%.",
        )

    allocations = [
        Allocation(
            name=a.name, percent=a.percent, tge_unlock=a.tge_unlock,
            cliff_months=a.cliff_months, vesting_months=a.vesting_months,
            is_sell_pressure=a.is_sell_pressure,
        )
        for a in req.allocations
    ]

    liq_injections = [
        LiquidityInjection(
            month=li.month, tokens_added=li.tokens_added, usdc_added=li.usdc_added,
            usdc_added_green=li.usdc_added_green, usdc_added_red=li.usdc_added_red,
        )
        for li in req.liquidity_injections
        if li.month <= req.simulation_months
    ]

    sim_input = SimulationInput(
        total_supply=req.total_supply,
        listing_price=req.listing_price,
        allocations=allocations,
        liquidity_allocation_percent=req.liquidity_allocation_percent,
        monthly_buyers=req.monthly_buyers,
        avg_spend_per_buyer=req.avg_spend_per_buyer,
        user_growth_rate=req.user_growth_rate,
        simulation_months=min(req.simulation_months, 24),
        launch_buy_pressure_usd=req.launch_buy_pressure_usd,
        team_buy_month_1=req.team_buy_month_1,
        team_buy_month_2=req.team_buy_month_2,
        team_buy_month_3=req.team_buy_month_3,
        liquidity_injections=liq_injections,
    )

    try:
        result = run_simulation(sim_input)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))

    daily_data = [
        DayDataResponse(
            day=d.day, month=d.month,
            green=ScenarioBandResponse(price=d.green.price, upper=d.green.upper, lower=d.green.lower),
            yellow=ScenarioBandResponse(price=d.yellow.price, upper=d.yellow.upper, lower=d.yellow.lower),
            red=ScenarioBandResponse(price=d.red.price, upper=d.red.upper, lower=d.red.lower),
            tokens_unlocked=d.tokens_unlocked,
            buy_pressure_usd=d.buy_pressure_usd,
            circulating_supply=d.circulating_supply,
            supply_investors=d.supply_investors,
            supply_team_treasury=d.supply_team_treasury,
            supply_ecosystem=d.supply_ecosystem,
            supply_other=d.supply_other,
        )
        for d in result.daily_data
    ]

    scenarios = [
        ScenarioSummaryResponse(
            name=s.name, color=s.color, sell_through_rate=s.sell_through_rate,
            final_price=s.final_price, max_drawdown_pct=s.max_drawdown_pct,
            worst_drawdown_month=s.worst_drawdown_month,
            final_price_upper=s.final_price_upper, final_price_lower=s.final_price_lower,
        )
        for s in result.scenarios
    ]

    return SimulationResponse(
        listing_price=result.listing_price, fdv=result.fdv, k=result.k,
        initial_pool_x=result.initial_pool_x, initial_pool_y=result.initial_pool_y,
        daily_data=daily_data, scenarios=scenarios,
        total_buy_pressure_usd=result.total_buy_pressure_usd,
        total_sell_pressure_tokens=result.total_sell_pressure_tokens,
    )


# Only serve the exported website. The project files are outside the public root.
site = Path(__file__).resolve().parent / "frontend" / "out"
app.mount("/", StaticFiles(directory=site, html=True), name="website")

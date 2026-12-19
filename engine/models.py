"""Data models for the tokenomics simulator."""

from dataclasses import dataclass, field


@dataclass
class LiquidityInjection:
    month: int              # month to inject (1-24)
    tokens_added: float     # tokens to add to pool x (same across all scenarios)
    usdc_added: float       # USDC to add to pool y (baseline/yellow scenario)
    usdc_added_green: float = 0.0   # USDC for conservative scenario (uses green price)
    usdc_added_red: float = 0.0     # USDC for aggressive scenario (uses red price)


@dataclass
class Allocation:
    name: str
    percent: float              # % of total supply (e.g. 20.0 = 20%)
    tge_unlock: float = 0.0     # % unlocked at TGE (e.g. 10.0 = 10%)
    cliff_months: int = 0       # months before vesting starts
    vesting_months: int = 0     # linear vesting duration in months
    is_sell_pressure: bool = True


@dataclass
class SimulationInput:
    total_supply: int
    listing_price: float
    allocations: list[Allocation]
    liquidity_allocation_percent: float  # % of total supply for liquidity
    monthly_buyers: int                  # initial number of buyers at month 0
    avg_spend_per_buyer: float           # $ per buyer per month
    user_growth_rate: float              # MoM growth as decimal (0.075 = 7.5%)
    simulation_months: int = 24          # max 24
    launch_buy_pressure_usd: float = 0.0          # one-time buy pressure at launch (M1)
    team_buy_month_1: float = 0.0                  # team $ injection month 1
    team_buy_month_2: float = 0.0                  # team $ injection month 2
    team_buy_month_3: float = 0.0                  # team $ injection month 3
    liquidity_injections: list[LiquidityInjection] = field(default_factory=list)


@dataclass
class ScenarioBand:
    """Price data for one scenario: center line + upper/lower band."""
    price: float        # center line (user's exact growth rate)
    upper: float        # +3% growth rate
    lower: float        # -3% growth rate


@dataclass
class DayData:
    day: int                            # 0 = listing, 1..720 = trading days
    month: float                        # day / 30, for labeling
    green: ScenarioBand
    yellow: ScenarioBand
    red: ScenarioBand
    tokens_unlocked: float              # tokens unlocking this day (before sell-through)
    buy_pressure_usd: float             # USD buy pressure this day (center run)
    circulating_supply: float           # cumulative tokens unlocked
    # Per-category cumulative supply for stacked chart
    supply_investors: float = 0.0       # seed + strategic + public investors
    supply_team_treasury: float = 0.0   # team + treasury
    supply_ecosystem: float = 0.0       # ecosystem + airdrop
    supply_other: float = 0.0           # other


@dataclass
class ScenarioSummary:
    name: str
    color: str
    sell_through_rate: float
    final_price: float
    max_drawdown_pct: float         # negative number, e.g. -43.3
    worst_drawdown_month: float     # month (can be fractional, e.g. 5.3)
    final_price_upper: float        # +3% growth
    final_price_lower: float        # -3% growth


@dataclass
class SimulationResult:
    listing_price: float
    fdv: float
    k: float
    initial_pool_x: float
    initial_pool_y: float
    daily_data: list[DayData]
    scenarios: list[ScenarioSummary]
    total_buy_pressure_usd: float
    total_sell_pressure_tokens: float  # at 100% sell-through (red)

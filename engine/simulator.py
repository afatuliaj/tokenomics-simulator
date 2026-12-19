"""
Tokenomics Simulator — Constant Product Market Maker (CPMM) Engine

Daily resolution: 30 days per month, biphasic (sell then buy) each day.
Monthly sell/buy pressure divided by 30 for each day.
User growth compounds monthly — within a month, daily amounts are flat.

Day numbering:
  Day 0 = listing price (no trading)
  Days 1-30 = month 1 (TGE unlocks + launch buy pressure)
  Days 31-60 = month 2, etc.

k is set once from initial liquidity and NEVER changes.
Max simulation: 24 months = 720 trading days.
"""

import random

from .models import (
    Allocation,
    DayData,
    ScenarioBand,
    ScenarioSummary,
    SimulationInput,
    SimulationResult,
)

LIQUIDITY_POOL_FRACTION = 0.33
DAYS_PER_MONTH = 30

SCENARIOS = [
    {"name": "Conservative", "color": "green", "rate": 0.50},
    {"name": "Moderate",     "color": "yellow", "rate": 0.75},
    {"name": "Aggressive",   "color": "red",    "rate": 1.00},
]

GROWTH_OFFSETS = [0.0, 0.03, -0.03]


def calculate_monthly_unlock(
    allocations: list[Allocation],
    total_supply: int,
    month: int,
) -> float:
    """Calculate total tokens unlocking in a given trading month.
    month=1 -> TGE unlocks, month=2+ -> vesting.
    """
    total_unlock = 0.0
    for alloc in allocations:
        if not alloc.is_sell_pressure:
            continue
        tokens_allocated = total_supply * alloc.percent / 100.0
        if month == 1:
            unlock = tokens_allocated * alloc.tge_unlock / 100.0
        elif (alloc.vesting_months > 0
              and month > (alloc.cliff_months + 1)
              and month <= (alloc.cliff_months + 1 + alloc.vesting_months)):
            remaining = tokens_allocated * (1.0 - alloc.tge_unlock / 100.0)
            unlock = remaining / alloc.vesting_months
        else:
            unlock = 0.0
        total_unlock += unlock
    return total_unlock


# Category groupings for stacked supply chart
INVESTOR_NAMES = {"seed investors", "strategic investors", "public investors"}
TEAM_TREASURY_NAMES = {"team", "treasury"}
ECOSYSTEM_NAMES = {"ecosystem", "airdrop"}


def _alloc_unlock_for_month(alloc: Allocation, total_supply: int, month: int) -> float:
    """Tokens unlocking from a single allocation in a given trading month."""
    tokens_allocated = total_supply * alloc.percent / 100.0
    if month == 1:
        return tokens_allocated * alloc.tge_unlock / 100.0
    elif (alloc.vesting_months > 0
          and month > (alloc.cliff_months + 1)
          and month <= (alloc.cliff_months + 1 + alloc.vesting_months)):
        remaining = tokens_allocated * (1.0 - alloc.tge_unlock / 100.0)
        return remaining / alloc.vesting_months
    return 0.0


def calculate_monthly_unlock_by_category(
    allocations: list[Allocation],
    total_supply: int,
    month: int,
) -> dict[str, float]:
    """Returns {investors, team_treasury, ecosystem, other} unlock totals for a month."""
    result = {"investors": 0.0, "team_treasury": 0.0, "ecosystem": 0.0, "other": 0.0}
    for alloc in allocations:
        if not alloc.is_sell_pressure:
            continue
        unlock = _alloc_unlock_for_month(alloc, total_supply, month)
        name_lower = alloc.name.lower()
        if name_lower in INVESTOR_NAMES:
            result["investors"] += unlock
        elif name_lower in TEAM_TREASURY_NAMES:
            result["team_treasury"] += unlock
        elif name_lower in ECOSYSTEM_NAMES:
            result["ecosystem"] += unlock
        else:
            result["other"] += unlock
    return result


def _get_extra_buy_pressure_monthly(inputs: SimulationInput, month: int) -> float:
    """Extra buy pressure for a specific trading month (launch + team)."""
    extra = 0.0
    if month == 1:
        extra += inputs.launch_buy_pressure_usd
        extra += inputs.team_buy_month_1
    elif month == 2:
        extra += inputs.team_buy_month_2
    elif month == 3:
        extra += inputs.team_buy_month_3
    return extra


DAILY_VOLATILITY = 0.005  # 0.5% daily price volatility (subtle noise around baseline)


def _run_single_path(
    k: float,
    x_initial: float,
    y_initial: float,
    sell_through_rate: float,
    daily_sell_tokens: list[float],
    daily_buy_usd: list[float],
    seed: int = 0,
    liquidity_injections: list[tuple[int, float, float]] | None = None,
) -> list[float]:
    """Run one simulation path at daily resolution with market noise.
    Returns list of avg daily prices.

    Noise is applied as a random external trade each day that shifts the pool
    composition, simulating market participants beyond the modeled buy/sell.
    This compounds over time, creating realistic price variation and band spread.

    liquidity_injections: list of (day_index, tokens_to_add, usdc_to_add).
    When reached, both sides of the pool grow and k is recalculated.
    """
    rng = random.Random(seed)
    x = x_initial
    y = y_initial
    prices = []
    injection_days = {d: (t, u) for d, t, u in (liquidity_injections or [])}

    for day_idx in range(len(daily_sell_tokens)):
        # Apply liquidity injection before trading (k changes from here)
        if day_idx in injection_days:
            inj_tokens, inj_usdc = injection_days[day_idx]
            x += inj_tokens
            y += inj_usdc
            k = x * y

        tokens_sold = daily_sell_tokens[day_idx] * sell_through_rate

        # STEP 1: BUY PRESSURE (USDC enters pool, tokens leave)
        # n USDC added to y, new x = k / (y + n), price = new_y / new_x
        y_after_buy = y + daily_buy_usd[day_idx]
        x_after_buy = k / y_after_buy
        price_after_buy = y_after_buy / x_after_buy

        # STEP 2: SELL PRESSURE (tokens enter pool, USDC leaves)
        # m tokens added to the NEW x from step 1, new y = k / (x + m)
        x_after_sell = x_after_buy + tokens_sold
        y_after_sell = k / x_after_sell
        price_after_sell = y_after_sell / x_after_sell

        # STEP 3: Average the two step prices
        avg_price = (price_after_buy + price_after_sell) / 2.0

        # STEP 4: External market noise (compounds over time)
        noise_factor = rng.gauss(0, DAILY_VOLATILITY)
        noise_usd = y_after_sell * noise_factor
        y_noisy = max(y_after_sell + noise_usd, y_after_sell * 0.5)
        x_noisy = k / y_noisy
        noisy_price = y_noisy / x_noisy

        # Blend the avg-of-steps price with the noise-adjusted price
        final_price = (avg_price + noisy_price) / 2.0
        prices.append(final_price)

        # Pool carries forward with noise applied
        x = x_noisy
        y = y_noisy

    return prices


def run_simulation(inputs: SimulationInput) -> SimulationResult:
    """Run the CPMM simulation at daily resolution."""

    sim_months = min(inputs.simulation_months, 24)
    total_days = sim_months * DAYS_PER_MONTH

    # --- Initialize liquidity pool ---
    liq_tokens = inputs.total_supply * inputs.liquidity_allocation_percent / 100.0
    x_initial = liq_tokens * LIQUIDITY_POOL_FRACTION
    y_initial = x_initial * inputs.listing_price
    k = x_initial * y_initial

    if k == 0:
        raise ValueError(
            "Liquidity pool k=0. Check that liquidity_allocation_percent and listing_price are > 0."
        )

    # --- Pre-compute daily sell tokens and daily buy USD for each growth variant ---
    # For each trading month, compute monthly totals then divide by 30

    # Monthly unlock tokens
    monthly_unlocks = []
    for m in range(1, sim_months + 1):
        monthly_unlocks.append(calculate_monthly_unlock(
            inputs.allocations, inputs.total_supply, m
        ))

    # Monthly category unlocks (for stacked supply chart)
    monthly_cat_unlocks: list[dict[str, float]] = []
    for m in range(1, sim_months + 1):
        monthly_cat_unlocks.append(calculate_monthly_unlock_by_category(
            inputs.allocations, inputs.total_supply, m
        ))

    # Monthly extra buy (launch + team)
    monthly_extra_buy = []
    for m in range(1, sim_months + 1):
        monthly_extra_buy.append(_get_extra_buy_pressure_monthly(inputs, m))

    # Build daily arrays: sell tokens (same for all growth variants)
    daily_sell_tokens: list[float] = []
    for m_idx in range(sim_months):
        daily_amount = monthly_unlocks[m_idx] / DAYS_PER_MONTH
        daily_sell_tokens.extend([daily_amount] * DAYS_PER_MONTH)

    # Build daily buy USD arrays per growth offset
    # Growth compounds monthly: month m has buyers = base * (1+rate)^m_idx
    # Within a month, daily buy = (monthly_organic + monthly_extra) / 30
    daily_buy_by_offset: dict[str, list[float]] = {}
    for offset in GROWTH_OFFSETS:
        label = "center" if offset == 0.0 else ("upper" if offset > 0 else "lower")
        growth = inputs.user_growth_rate + offset
        daily_buy: list[float] = []
        current_buyers = float(inputs.monthly_buyers)
        for m_idx in range(sim_months):
            # Apply growth with decay:
            #   Months 1-12 (m_idx 0-11): full growth rate
            #   Months 13-18 (m_idx 12-17): 25% of growth (dropped 75%)
            #   Months 19+ (m_idx 18+): 12.5% of growth (dropped another 50%)
            if m_idx > 0:
                if m_idx >= 18:
                    effective_growth = growth * 0.125
                elif m_idx >= 12:
                    effective_growth = growth * 0.25
                else:
                    effective_growth = growth
                current_buyers = current_buyers * (1.0 + effective_growth)
            monthly_organic = current_buyers * inputs.avg_spend_per_buyer
            monthly_total = monthly_organic + monthly_extra_buy[m_idx]
            daily_buy.extend([monthly_total / DAYS_PER_MONTH] * DAYS_PER_MONTH)
        daily_buy_by_offset[label] = daily_buy

    # --- Convert liquidity injections from months to day indices (per scenario) ---
    injection_days_by_color: dict[str, list[tuple[int, float, float]]] = {
        "green": [], "yellow": [], "red": []
    }
    if inputs.liquidity_injections:
        for inj in inputs.liquidity_injections:
            day_idx = (inj.month - 1) * DAYS_PER_MONTH
            injection_days_by_color["yellow"].append(
                (day_idx, inj.tokens_added, inj.usdc_added))
            injection_days_by_color["green"].append(
                (day_idx, inj.tokens_added, inj.usdc_added_green or inj.usdc_added))
            injection_days_by_color["red"].append(
                (day_idx, inj.tokens_added, inj.usdc_added_red or inj.usdc_added))

    # --- Run 9 paths: one noise seed per scenario, shared across its three
    # growth variants so upper/center/lower stay ordered and the band renders
    # as a coherent ribbon instead of crossing itself ---
    paths: dict[str, dict[str, list[float]]] = {}
    for i, scenario in enumerate(SCENARIOS):
        color = scenario["color"]
        rate = scenario["rate"]
        scenario_seed = 42 + i  # deterministic base seed
        paths[color] = {}
        for offset in GROWTH_OFFSETS:
            label = "center" if offset == 0.0 else ("upper" if offset > 0 else "lower")
            paths[color][label] = _run_single_path(
                k=k,
                x_initial=x_initial,
                y_initial=y_initial,
                sell_through_rate=rate,
                daily_sell_tokens=daily_sell_tokens,
                daily_buy_usd=daily_buy_by_offset[label],
                seed=scenario_seed,
                liquidity_injections=injection_days_by_color[color],
            )

    # --- Build daily output data ---
    daily_data: list[DayData] = []

    # Day 0: listing price
    listing_band = ScenarioBand(
        price=inputs.listing_price,
        upper=inputs.listing_price,
        lower=inputs.listing_price,
    )
    daily_data.append(DayData(
        day=0,
        month=0.0,
        green=listing_band,
        yellow=listing_band,
        red=listing_band,
        tokens_unlocked=0.0,
        buy_pressure_usd=0.0,
        circulating_supply=0.0,
    ))

    # Cumulative tracking
    cumulative_unlocked = 0.0
    cum_investors = 0.0
    cum_team_treasury = 0.0
    cum_ecosystem = 0.0
    cum_other = 0.0
    total_buy_pressure = 0.0
    total_sell_tokens_sum = 0.0

    for day_idx in range(total_days):
        day_num = day_idx + 1
        month_float = day_num / DAYS_PER_MONTH
        m_idx = day_idx // DAYS_PER_MONTH  # 0-indexed month

        tokens_today = daily_sell_tokens[day_idx]
        cumulative_unlocked += tokens_today
        total_sell_tokens_sum += tokens_today

        # Per-category daily accumulation
        cat = monthly_cat_unlocks[m_idx]
        cum_investors += cat["investors"] / DAYS_PER_MONTH
        cum_team_treasury += cat["team_treasury"] / DAYS_PER_MONTH
        cum_ecosystem += cat["ecosystem"] / DAYS_PER_MONTH
        cum_other += cat["other"] / DAYS_PER_MONTH

        buy_today = daily_buy_by_offset["center"][day_idx]
        total_buy_pressure += buy_today

        daily_data.append(DayData(
            day=day_num,
            month=round(month_float, 2),
            green=ScenarioBand(
                price=paths["green"]["center"][day_idx],
                upper=paths["green"]["upper"][day_idx],
                lower=paths["green"]["lower"][day_idx],
            ),
            yellow=ScenarioBand(
                price=paths["yellow"]["center"][day_idx],
                upper=paths["yellow"]["upper"][day_idx],
                lower=paths["yellow"]["lower"][day_idx],
            ),
            red=ScenarioBand(
                price=paths["red"]["center"][day_idx],
                upper=paths["red"]["upper"][day_idx],
                lower=paths["red"]["lower"][day_idx],
            ),
            tokens_unlocked=tokens_today,
            supply_investors=cum_investors,
            supply_team_treasury=cum_team_treasury,
            supply_ecosystem=cum_ecosystem,
            supply_other=cum_other,
            buy_pressure_usd=buy_today,
            circulating_supply=cumulative_unlocked,
        ))

    # --- Scenario summaries ---
    scenario_summaries = []
    for scenario in SCENARIOS:
        color = scenario["color"]
        center_prices = paths[color]["center"]
        upper_prices = paths[color]["upper"]
        lower_prices = paths[color]["lower"]

        final_price = center_prices[-1]
        min_price = min(center_prices)
        max_drawdown_pct = ((min_price - inputs.listing_price) / inputs.listing_price) * 100.0
        worst_day = center_prices.index(min_price) + 1
        worst_month = worst_day / DAYS_PER_MONTH

        scenario_summaries.append(ScenarioSummary(
            name=scenario["name"],
            color=color,
            sell_through_rate=scenario["rate"],
            final_price=final_price,
            max_drawdown_pct=round(max_drawdown_pct, 2),
            worst_drawdown_month=round(worst_month, 1),
            final_price_upper=upper_prices[-1],
            final_price_lower=lower_prices[-1],
        ))

    return SimulationResult(
        listing_price=inputs.listing_price,
        fdv=inputs.total_supply * inputs.listing_price,
        k=k,
        initial_pool_x=x_initial,
        initial_pool_y=y_initial,
        daily_data=daily_data,
        scenarios=scenario_summaries,
        total_buy_pressure_usd=total_buy_pressure,
        total_sell_pressure_tokens=total_sell_tokens_sum,
    )

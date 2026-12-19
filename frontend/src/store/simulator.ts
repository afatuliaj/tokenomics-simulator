import { create } from "zustand";

export interface Allocation {
  id: string;
  name: string;
  percent: number;
  tge_unlock: number;
  cliff_months: number;
  vesting_months: number;
  is_sell_pressure: boolean;
}

export interface LiquidityInjection {
  id: string;
  month: number;
  tokens_added: number;
  usdc_added: number;
  usdc_added_green: number;
  usdc_added_red: number;
}

export interface SimulationResult {
  listing_price: number;
  fdv: number;
  k: number;
  initial_pool_x: number;
  initial_pool_y: number;
  daily_data: Array<{
    day: number;
    month: number;
    green: { price: number; upper: number; lower: number };
    yellow: { price: number; upper: number; lower: number };
    red: { price: number; upper: number; lower: number };
    tokens_unlocked: number;
    buy_pressure_usd: number;
    circulating_supply: number;
    supply_investors: number;
    supply_team_treasury: number;
    supply_ecosystem: number;
    supply_other: number;
  }>;
  scenarios: Array<{
    name: string;
    color: string;
    sell_through_rate: number;
    final_price: number;
    max_drawdown_pct: number;
    worst_drawdown_month: number;
    final_price_upper: number;
    final_price_lower: number;
  }>;
  total_buy_pressure_usd: number;
  total_sell_pressure_tokens: number;
}

const DEFAULT_ALLOCATIONS: Allocation[] = [
  { id: "seed", name: "Seed Investors", percent: 10, tge_unlock: 5, cliff_months: 6, vesting_months: 24, is_sell_pressure: true },
  { id: "strategic", name: "Strategic Investors", percent: 8, tge_unlock: 5, cliff_months: 6, vesting_months: 18, is_sell_pressure: true },
  { id: "public", name: "Public Investors", percent: 5, tge_unlock: 20, cliff_months: 0, vesting_months: 6, is_sell_pressure: true },
  { id: "team", name: "Team", percent: 20, tge_unlock: 0, cliff_months: 12, vesting_months: 24, is_sell_pressure: true },
  { id: "treasury", name: "Treasury", percent: 15, tge_unlock: 0, cliff_months: 0, vesting_months: 24, is_sell_pressure: true },
  { id: "ecosystem", name: "Ecosystem", percent: 25, tge_unlock: 5, cliff_months: 0, vesting_months: 24, is_sell_pressure: true },
  { id: "airdrop", name: "Airdrop", percent: 5, tge_unlock: 100, cliff_months: 0, vesting_months: 0, is_sell_pressure: true },
  { id: "other", name: "Other", percent: 5, tge_unlock: 0, cliff_months: 3, vesting_months: 12, is_sell_pressure: true },
  { id: "liquidity", name: "Liquidity", percent: 7, tge_unlock: 0, cliff_months: 0, vesting_months: 0, is_sell_pressure: false },
];

interface SimulatorState {
  // Page 1: Token Setup
  projectName: string;
  tokenTicker: string;
  totalSupply: number;
  listingPrice: number;

  // Page 2: Allocations
  allocations: Allocation[];
  selectedAllocationId: string | null;

  // Page 3: Buy Pressure
  monthlyBuyers: number;
  avgSpendPerBuyer: number;
  userGrowthRate: number;
  launchBuyPressurePct: number;     // 1, 3, or 5 (% of FDV)
  teamBuyMonth1: number;
  teamBuyMonth2: number;
  teamBuyMonth3: number;

  // Page 4: Results
  simulationMonths: number;
  result: SimulationResult | null;
  isSimulating: boolean;

  // Liquidity Injections
  liquidityInjections: LiquidityInjection[];
  showInjectionPanel: boolean;

  // Navigation
  currentStep: number;

  // Actions
  setTokenSetup: (data: { projectName: string; tokenTicker: string; totalSupply: number; listingPrice: number }) => void;
  setAllocations: (allocations: Allocation[]) => void;
  selectAllocation: (id: string | null) => void;
  updateAllocation: (id: string, data: Partial<Allocation>) => void;
  setBuyPressure: (data: Partial<{
    monthlyBuyers: number;
    avgSpendPerBuyer: number;
    userGrowthRate: number;
    launchBuyPressurePct: number;
    teamBuyMonth1: number;
    teamBuyMonth2: number;
    teamBuyMonth3: number;
  }>) => void;
  setSimulationMonths: (months: number) => void;
  setResult: (result: SimulationResult | null) => void;
  setIsSimulating: (v: boolean) => void;
  setCurrentStep: (step: number) => void;
  nextStep: () => void;
  prevStep: () => void;

  // Liquidity Injection actions
  addLiquidityInjection: (injection: LiquidityInjection) => void;
  removeLiquidityInjection: (id: string) => void;
  setShowInjectionPanel: (show: boolean) => void;
}

export const useSimulatorStore = create<SimulatorState>((set) => ({
  projectName: "",
  tokenTicker: "",
  totalSupply: 1_000_000_000,
  listingPrice: 0.01,

  allocations: DEFAULT_ALLOCATIONS,
  selectedAllocationId: DEFAULT_ALLOCATIONS[0].id,

  monthlyBuyers: 10_000,
  avgSpendPerBuyer: 5,
  userGrowthRate: 0.075,
  launchBuyPressurePct: 3,
  teamBuyMonth1: 0,
  teamBuyMonth2: 0,
  teamBuyMonth3: 0,

  simulationMonths: 24,
  result: null,
  isSimulating: false,

  liquidityInjections: [],
  showInjectionPanel: false,

  currentStep: 1,

  setTokenSetup: (data) => set(data),
  setAllocations: (allocations) => set({ allocations }),
  selectAllocation: (id) => set({ selectedAllocationId: id }),
  updateAllocation: (id, data) =>
    set((state) => ({
      allocations: state.allocations.map((a) =>
        a.id === id ? { ...a, ...data } : a
      ),
    })),
  setBuyPressure: (data) => set((state) => ({ ...state, ...data })),
  setSimulationMonths: (months) => set({ simulationMonths: months }),
  setResult: (result) => set({ result }),
  setIsSimulating: (v) => set({ isSimulating: v }),
  setCurrentStep: (step) => set({ currentStep: step }),
  nextStep: () => set((state) => ({ currentStep: Math.min(state.currentStep + 1, 4) })),
  prevStep: () => set((state) => ({ currentStep: Math.max(state.currentStep - 1, 1) })),

  addLiquidityInjection: (injection) =>
    set((state) => ({
      liquidityInjections: state.liquidityInjections.length < 2
        ? [...state.liquidityInjections, injection]
        : state.liquidityInjections,
    })),
  removeLiquidityInjection: (id) =>
    set((state) => ({
      liquidityInjections: state.liquidityInjections.filter((i) => i.id !== id),
    })),
  setShowInjectionPanel: (show) => set({ showInjectionPanel: show }),
}));

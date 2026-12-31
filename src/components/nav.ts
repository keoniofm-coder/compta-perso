import {
  ArrowLeftRight,
  BriefcaseBusiness,
  CalendarClock,
  Gem,
  LayoutDashboard,
  Landmark,
  Receipt,
  Settings as SettingsIcon,
  TrendingUp,
  Wallet,
  type LucideIcon,
} from 'lucide-react'

export interface NavItem {
  path: string
  label: string
  short: string
  hint: string
  icon: LucideIcon
  color: string
  group: 'home' | 'daily' | 'invest' | 'pro' | 'settings'
}

export const NAV: NavItem[] = [
  { path: '/', label: 'Tableau de bord', short: 'Accueil', hint: "Vue d'ensemble", icon: LayoutDashboard, color: '#7c5cff', group: 'home' },
  { path: '/comptes', label: 'Comptes', short: 'Comptes', hint: 'Banques, livrets, crypto, pro', icon: Landmark, color: '#2a78d6', group: 'daily' },
  { path: '/courant', label: 'Compte courant', short: 'Courant', hint: 'Suivi du quotidien', icon: Wallet, color: '#0ea5e9', group: 'daily' },
  { path: '/mouvements', label: 'Entrées & sorties', short: 'Mouvements', hint: 'Historique et filtres', icon: ArrowLeftRight, color: '#10b981', group: 'daily' },
  { path: '/fixes', label: 'Fixes & échéancier', short: 'Fixes', hint: 'Salaires, charges, abonnements', icon: CalendarClock, color: '#f59e0b', group: 'daily' },
  { path: '/placements', label: 'Placements', short: 'Placements', hint: 'Actions, ETF, crypto, assurance-vie', icon: TrendingUp, color: '#8b5cf6', group: 'invest' },
  { path: '/achats', label: 'Achats & ventes', short: 'Achats', hint: "Prix d'entrée et quantités", icon: Receipt, color: '#14b8a6', group: 'invest' },
  { path: '/patrimoine', label: 'Patrimoine', short: 'Patrimoine', hint: 'Ce que tu possèdes', icon: Gem, color: '#ec4899', group: 'invest' },
  { path: '/agence', label: 'Agence', short: 'Agence', hint: "Chiffre d'affaires, salaires, résultat", icon: BriefcaseBusiness, color: '#f43f5e', group: 'pro' },
  { path: '/reglages', label: 'Réglages', short: 'Réglages', hint: 'Profil, devises, données', icon: SettingsIcon, color: '#64748b', group: 'settings' },
]

export const NAV_GROUPS: { id: NavItem['group']; label: string | null }[] = [
  { id: 'home', label: null },
  { id: 'daily', label: 'Au quotidien' },
  { id: 'invest', label: 'Investir' },
  { id: 'pro', label: 'Pro' },
]

export function isActive(route: string, path: string) {
  return path === '/' ? route === '/' : route === path || route.startsWith(`${path}/`)
}

export function navFor(route: string) {
  return NAV.find((n) => isActive(route, n.path)) ?? NAV[0]
}

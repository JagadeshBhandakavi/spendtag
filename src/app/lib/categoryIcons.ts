import { ArrowLeftRight, Clapperboard, Plane, ReceiptText, ShoppingBag, UtensilsCrossed, Wallet, type LucideIcon } from 'lucide-react'

import type { Category } from '../../nlp/categories'

export const CATEGORY_ICONS: Record<Category, LucideIcon> = {
  Food: UtensilsCrossed,
  Travel: Plane,
  Bills: ReceiptText,
  Shopping: ShoppingBag,
  Entertainment: Clapperboard,
  Income: Wallet,
  Transfers: ArrowLeftRight,
}

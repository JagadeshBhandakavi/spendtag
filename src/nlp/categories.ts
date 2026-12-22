export const CATEGORIES = ['Food', 'Travel', 'Bills', 'Shopping', 'Entertainment', 'Income', 'Transfers'] as const

export type Category = (typeof CATEGORIES)[number]

export interface CategoryInfo {
  color: string
  short: string
  description: string
  clues: string[]
  example: string
}

export const CATEGORY_INFO: Record<Category, CategoryInfo> = {
  Food: {
    color: '#e4572e',
    short: 'Food',
    description: 'Restaurants, cafes, food delivery and groceries.',
    clues: ['swiggy', 'zomato', 'restaurant', 'grocery', 'cafe', 'canteen'],
    example: 'Rs.450.00 debited from A/c XX4412 to SWIGGY*ORDER. UPI Ref 614233. Avl Bal Rs 12,480.50',
  },
  Travel: {
    color: '#2f6bff',
    short: 'Trvl',
    description: 'Cabs, fuel, flights, trains, hotels, tolls and parking.',
    clues: ['uber', 'ola', 'irctc', 'flight', 'hotel', 'petrol', 'fastag'],
    example: 'Rs 1,245 debited to IRCTC train ticket. UPI Ref 551230. Avl Bal Rs 8,210.',
  },
  Bills: {
    color: '#7a5af8',
    short: 'Bill',
    description: 'Phone, internet, power, gas, rent, EMI, insurance and tax.',
    clues: ['airtel', 'jio', 'electricity', 'emi', 'insurance', 'rent', 'bill'],
    example: 'Airtel postpaid bill Rs 599 paid via UPI. Avl Bal Rs 6,410.',
  },
  Shopping: {
    color: '#d6336c',
    short: 'Shop',
    description: 'Online orders, fashion, electronics, footwear and home goods.',
    clues: ['amazon', 'flipkart', 'myntra', 'store', 'fashion', 'electronics'],
    example: 'Flipkart order Rs 1,899 paid using card XX6612. Avl Bal Rs 14,210.',
  },
  Entertainment: {
    color: '#b7791f',
    short: 'Ent',
    description: 'Streaming plans, movie tickets, games and events.',
    clues: ['netflix', 'spotify', 'pvr', 'bookmyshow', 'steam', 'subscription'],
    example: 'Netflix subscription Rs 649 debited from card XX2211.',
  },
  Income: {
    color: '#1e8e5a',
    short: 'Inc',
    description: 'Salary, interest, refunds, cashback and other money in.',
    clues: ['salary', 'credited', 'refund', 'cashback', 'interest', 'dividend'],
    example: 'Your A/c XX4412 is credited with Rs 85,000 towards salary from ACME INFOTECH. Ref 77123.',
  },
  Transfers: {
    color: '#0e7490',
    short: 'Trns',
    description: 'Money sent to people, ATM cash and moves between accounts.',
    clues: ['sent', 'received', 'neft', 'imps', 'atm', 'withdrawal', 'wallet'],
    example: 'Rs 2,000 transferred to RAHUL SHARMA via UPI. Ref 771223.',
  },
}

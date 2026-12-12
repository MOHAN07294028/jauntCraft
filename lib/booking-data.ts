export const TOUR_CATEGORIES = [
  'Desert Safari',
  'City Tours',
  'Adventure',
  'Luxury',
]

export const BOOKING_CATEGORIES = ['All Tours', ...TOUR_CATEGORIES]

export const TOUR_CONFIRMATION_OPTIONS = [
  'Instant Confirmation',
  'On Request',
  'Limited Availability',
]

export const TOUR_VISUAL_OPTIONS = [
  { value: 'desert', label: 'Desert' },
  { value: 'city', label: 'City' },
  { value: 'adventure', label: 'Adventure' },
  { value: 'mountain', label: 'Mountain' },
  { value: 'helicopter', label: 'Helicopter' },
]

export const TOUR_CURRENCIES = ['INR', 'AED', 'USD', 'EUR']

export const BOOKING_PRICING = {
  childRate: 0.5,
  feeRate: 0.05,
  adultAgeLabel: 'Age 12+',
  childAgeLabel: 'Age 2–11',
}

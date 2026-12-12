'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Alert,
  App,
  Button,
  Card,
  ConfigProvider,
  DatePicker,
  Empty,
  Input,
  InputNumber,
  Radio,
  Segmented,
  Spin,
  Tag,
} from 'antd'
import {
  CheckCircle2,
  ChevronRight,
  CircleHelp,
  Compass,
  MapPin,
  Search,
  Users,
} from 'lucide-react'

const VISUAL_STYLES = {
  desert: 'from-amber-200 via-orange-300 to-rose-300',
  city: 'from-sky-200 via-cyan-300 to-blue-400',
  adventure: 'from-emerald-200 via-teal-300 to-sky-400',
  mountain: 'from-lime-200 via-emerald-300 to-cyan-400',
  helicopter: 'from-cyan-200 via-sky-300 to-indigo-400',
}

const money = (amount) =>
  new Intl.NumberFormat('en-AE', {
    maximumFractionDigits: 0,
  }).format(amount)

function BookingPageContent() {
  const router = useRouter()
  const { modal } = App.useApp()
  const [isReady, setIsReady] = useState(false)
  const [tours, setTours] = useState([])
  const [categories, setCategories] = useState([])
  const [pricing, setPricing] = useState(null)
  const [selectedTourId, setSelectedTourId] = useState('')
  const [activeCategory, setActiveCategory] = useState('')
  const [search, setSearch] = useState('')
  const [travelDate, setTravelDate] = useState('')
  const [adults, setAdults] = useState(2)
  const [children, setChildren] = useState(0)
  const [isLoadingTours, setIsLoadingTours] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    try {
      const storedUser = localStorage.getItem('user')
      if (!storedUser || storedUser === 'undefined' || storedUser === 'null') {
        router.replace('/login')
        return
      }

      const parsedUser = JSON.parse(storedUser)
      if (!parsedUser || typeof parsedUser !== 'object') {
        localStorage.removeItem('user')
        router.replace('/login')
        return
      }
      setIsReady(true)
    } catch {
      localStorage.removeItem('user')
      router.replace('/login')
    }
  }, [router])

  useEffect(() => {
    if (!isReady) return

    const loadTours = async () => {
      setIsLoadingTours(true)
      try {
        const response = await fetch('/api/bookings/tours')
        const data = await response.json()
        if (
          !response.ok ||
          !Array.isArray(data.tours) ||
          !Array.isArray(data.categories) ||
          !data.pricing
        ) {
          throw new Error(data.message || 'Unable to load tours.')
        }
        setTours(data.tours)
        setCategories(data.categories)
        setActiveCategory(data.categories[0] || '')
        setPricing(data.pricing)
        setSelectedTourId(data.tours[0]?.id || '')
      } catch (error) {
        console.error('Failed to load booking tours:', error)
        setErrorMessage(error.message || 'Unable to load tours.')
      } finally {
        setIsLoadingTours(false)
      }
    }

    loadTours()
  }, [isReady])

  const selectedTour = tours.find((tour) => tour.id === selectedTourId)
  const filteredTours = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase()
    return tours.filter((tour) => {
      const matchesCategory =
        activeCategory === categories[0] || tour.category === activeCategory
      const matchesSearch =
        !normalizedSearch ||
        `${tour.name} ${tour.category} ${tour.description}`
          .toLowerCase()
          .includes(normalizedSearch)
      return matchesCategory && matchesSearch
    })
  }, [activeCategory, categories, search, tours])

  const subtotal = selectedTour
    ? adults * selectedTour.price +
    children * selectedTour.price * (pricing?.childRate || 0)
    : 0
  const fees = Math.round(subtotal * (pricing?.feeRate || 0) * 100) / 100
  const total = subtotal + fees

  const submitBooking = async (status) => {
    if (!selectedTour || !travelDate) return
    setIsSubmitting(true)
    setErrorMessage('')

    try {
      const response = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tourId: selectedTour.id,
          travelDate,
          adults,
          children,
          status,
        }),
      })
      const data = await response.json()
      if (!response.ok || !data.success || !data.booking?.id) {
        throw new Error(data.message || 'Unable to save this booking.')
      }
      if (status === 'confirmed') {
        modal.success({
          title: 'Booking confirmed',
          content: 'Booking confirmed and added successfully.',
          onOk: () => router.push(`/dashboard/calendar?bookingId=${data.booking.id}`),
        })
      } else {
        modal.success({
          title: 'Enquiry saved',
          content: 'Enquiry saved as a draft.',
        })
      }
    } catch (error) {
      console.error('Failed to create booking:', error)
      modal.error({
        title: 'Booking failed',
        content: error.message || 'Unable to save this booking.',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  if (!isReady) {
    return (
      <div className="flex min-h-[calc(100vh-5rem)] items-center justify-center bg-slate-50 text-sm text-slate-500">
        <Spin size="large" />
      </div>
    )
  }

  return (
      <div className="min-h-[calc(100vh-5rem)] bg-[#f5f8fc] px-3 py-5 text-slate-900 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-[1440px]">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-xl font-semibold tracking-tight">Bookings</h1>
                  <p className="rounded-full bg-teal-100 px-2 py-1 text-[9px] font-semibold uppercase tracking-wide text-teal-800">
                    Create Booking Workspace
                  </p>
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              <Button onClick={() => router.push('/dashboard')}>
                Back to dashboard
              </Button>
            </div>
          </div>

          <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 px-4 py-4 sm:px-5">
                <div>
                  <div className="mb-1 flex items-center gap-2">
                    {/* <span className="rounded-full bg-teal-800 px-2.5 py-1 text-[10px] font-semibold text-white">
                      Step 1 of 3
                    </span> */}
                    <h2 className="text-md font-semibold">Select Already Created Tour</h2>
                  </div>
                  <p className="text-sm text-slate-500">
                    Choose a pre-configured itinerary package to schedule and assign passengers.
                  </p>
                </div>
                {/* <div className="flex items-center gap-2 text-[10px] font-medium text-slate-400">
                  <span className="flex items-center gap-1 text-teal-700">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-teal-100">1</span>
                    Select Tour
                  </span>
                  <ChevronRight size={13} />
                  <span className="flex items-center gap-1">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-100">2</span>
                    Passengers
                  </span>
                  <ChevronRight size={13} />
                  <span className="flex items-center gap-1">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-100">3</span>
                    Confirm
                  </span>
                </div> */}
              </div>

              <div className="border-b border-slate-100 px-4 py-3 sm:px-5">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <Input
                    prefix={<Search size={14} />}
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Filter tours by name..."
                    className="md:max-w-74"
                  />
                  <Segmented
                    value={activeCategory}
                    onChange={setActiveCategory}
                    options={categories}
                    className="max-w-full overflow-x-auto"
                  />
                </div>
              </div>

              {isLoadingTours ? (
                <div className="flex justify-center p-12"><Spin /></div>
              ) : (
                <div className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5">
                  {filteredTours.map((tour) => {
                    const isSelected = tour.id === selectedTourId
                    return (
                      <Card
                        key={tour.id}
                        onClick={() => {
                          setSelectedTourId(tour.id)
                        }}
                        hoverable
                        className={`cursor-pointer transition ${isSelected
                            ? 'border-teal-700 bg-teal-50/40 ring-1 ring-teal-700'
                            : 'border-slate-200 bg-white'
                          }`}
                        styles={{ body: { padding: 10 } }}
                      >
                        <div className="flex gap-2.5">
                          <div
                            className={`relative flex h-[68px] w-[84px] shrink-0 items-center justify-center overflow-hidden rounded-md bg-gradient-to-br ${VISUAL_STYLES[tour.visual] || 'from-sky-200 to-indigo-300'
                              }`}
                          >
                            <MapPin className="text-white drop-shadow" size={24} />
                            <span className="absolute inset-x-0 bottom-0 h-5 bg-gradient-to-t from-slate-900/20 to-transparent" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="mb-1 flex items-center justify-between gap-1">
                              <Tag color="cyan">{tour.category}</Tag>
                              <Radio
                                checked={isSelected}
                                onChange={() => setSelectedTourId(tour.id)}
                              />
                            </div>
                            <h3 className="line-clamp-2 text-xs font-semibold leading-4 text-slate-900">
                              {tour.name}
                            </h3>
                            <p className="mt-0.5 text-[10px] text-slate-500">{tour.duration}</p>
                          </div>
                        </div>
                        <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2 text-[10px]">
                          <span className="flex items-center gap-1 text-slate-500">
                            <CheckCircle2 size={11} className="text-teal-700" />
                            {tour.confirmation}
                          </span>
                          <span className="font-semibold text-slate-800">
                            {tour.currency} {money(tour.price)}<span className="font-normal text-slate-500">/pax</span>
                          </span>
                        </div>
                      </Card>
                    )
                  })}
                  {filteredTours.length === 0 && (
                    <div className="col-span-full py-10">
                      <Empty description="No tours match your search." />
                    </div>
                  )}
                </div>
              )}
            </section>

            <aside className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-semibold">Booking Summary</h2>
                <span className="rounded-full bg-teal-100 px-2 py-1 text-[9px] font-semibold uppercase tracking-wide text-teal-800">
                  Draft
                </span>
              </div>

              <div className="rounded-lg border border-slate-200 p-3">
                <p className="text-[9px] font-semibold uppercase tracking-wide text-teal-700">
                  Selected tour
                </p>
                {selectedTour ? (
                  <>
                    <h3 className="mt-1 text-xs font-semibold leading-5">{selectedTour.name}</h3>
                    <p className="mt-1 text-[10px] leading-4 text-slate-500">
                      {selectedTour.description}
                    </p>
                  </>
                ) : (
                  <p className="mt-1 text-xs text-slate-500">Choose a tour to continue.</p>
                )}
              </div>

              <div className="mt-4">
                <p className="mb-1.5 text-[10px] font-semibold text-slate-700">Travel date</p>
                <DatePicker
                  className="w-full"
                  format="MM/DD/YYYY"
                  placeholder="Select travel date"
                  disabledDate={(current) =>
                    current.format('YYYY-MM-DD') <= new Date().toISOString().slice(0, 10)
                  }
                  onChange={(value) => setTravelDate(value ? value.format('YYYY-MM-DD') : '')}
                />
              </div>

              <div className="mt-4">
                <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold text-slate-700">
                  <Users size={13} />
                  Pax count
                </div>
                {[
                  { name: 'Adults', hint: pricing?.adultAgeLabel || '', value: adults, setter: setAdults, min: 1 },
                  { name: 'Children', hint: `${pricing?.childAgeLabel || ''} (${Math.round((pricing?.childRate || 0) * 100)}% rate)`, value: children, setter: setChildren, min: 0 },
                ].map((passenger) => (
                  <div
                    key={passenger.name}
                    className="mb-2 flex items-center justify-between gap-2 rounded-md border border-slate-200 px-2.5 py-2"
                  >
                    <div>
                      <p className="text-[10px] font-semibold">{passenger.name}</p>
                      <p className="text-[9px] text-slate-500">{passenger.hint}</p>
                    </div>
                    <InputNumber
                      min={passenger.min}
                      value={passenger.value}
                      onChange={(value) => passenger.setter(value ?? passenger.min)}
                      aria-label={passenger.name}
                      controls
                      className="w-24"
                    />
                  </div>
                ))}
              </div>

              <div className="mt-3 rounded-lg border border-slate-200 p-3">
                <div className="flex justify-between text-[10px] text-slate-500">
                  <span>{adults} Adults{children ? ` + ${children} Children` : ''} × {selectedTour?.currency || ''} {selectedTour ? money(selectedTour.price) : '0'}</span>
                  <span>{selectedTour?.currency || ''} {money(subtotal)}</span>
                </div>
                <div className="mt-1.5 flex justify-between text-xs font-medium text-slate-900">
                  <span>VAT & Municipality Fees ({Math.round((pricing?.feeRate || 0) * 100)}%)</span>
                  <span>{selectedTour?.currency || ''} {money(fees)}</span>
                </div>
                <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2.5">
                  <span className="text-xs font-semibold">Total estimate</span>
                  <span className="text-base font-semibold text-teal-700">{selectedTour?.currency || ''} {money(total)}</span>
                </div>
              </div>

              {errorMessage && <Alert className="mt-3" type="error" showIcon title={errorMessage} />}

              <div className="mt-4 grid gap-2">
                <Button
                  type="primary"
                  disabled={!selectedTour || !travelDate || isSubmitting}
                  onClick={() => submitBooking('confirmed')}
                  className="h-10"
                >
                  {isSubmitting ? 'Saving booking...' : 'Confirm & Add to Calendar'}
                </Button>
                <Button
                  disabled={!selectedTour || !travelDate || isSubmitting}
                  onClick={() => submitBooking('draft')}
                >
                  Save as Enquiry Draft
                </Button>
              </div>
              <p className="mt-3 flex items-center gap-1.5 text-xs font-medium leading-5 text-slate-900">
                <CircleHelp size={12} />
                Estimates include VAT and municipality fees. Final price may vary.
              </p>
            </aside>
          </div>
        </div>
      </div>
  )
}

const BookingPage = () => (
  <ConfigProvider
    theme={{
      token: { colorPrimary: '#0f766e', borderRadius: 8 },
      components: {
        Segmented: {
          itemSelectedBg: '#000000',
          itemSelectedColor: '#ffffff',
        },
      },
    }}
  >
    <App>
      <BookingPageContent />
    </App>
  </ConfigProvider>
)

export default BookingPage

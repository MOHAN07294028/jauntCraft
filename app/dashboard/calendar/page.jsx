'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Alert, Button, Card, Empty, Spin, Tag } from 'antd'

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

const toDateKey = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate()
  ).padStart(2, '0')}`

const fromDateKey = (key) => {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(year, month - 1, day)
}

const getCalendarDays = (month) => {
  const firstDay = new Date(month.getFullYear(), month.getMonth(), 1)
  const mondayOffset = (firstDay.getDay() + 6) % 7
  const firstCell = new Date(month.getFullYear(), month.getMonth(), 1 - mondayOffset)

  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(firstCell)
    date.setDate(firstCell.getDate() + index)
    return date
  })
}

const formatDate = (dateKey) =>
  fromDateKey(dateKey).toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })

const formatMoney = (amount) =>
  new Intl.NumberFormat(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(
    Number(amount)
  )

const BookingCalendarPage = () => {
  const router = useRouter()
  const [isReady, setIsReady] = useState(false)
  const [loading, setLoading] = useState(true)
  const [bookings, setBookings] = useState([])
  const [selectedBookingId, setSelectedBookingId] = useState('')
  const [selectedDate, setSelectedDate] = useState(toDateKey(new Date()))
  const [currentMonth, setCurrentMonth] = useState(() => new Date())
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

    const loadBookings = async () => {
      setLoading(true)
      setErrorMessage('')
      try {
        const response = await fetch('/api/bookings')
        const data = await response.json()
        if (!response.ok || !Array.isArray(data.bookings)) {
          throw new Error(data.message || 'Unable to load bookings.')
        }

        setBookings(data.bookings)
        const requestedId = new URLSearchParams(window.location.search).get('bookingId')
        const requestedBooking = data.bookings.find(
          (booking) => String(booking.id) === requestedId
        )
        const initialBooking = requestedBooking || data.bookings[0]
        if (initialBooking) {
          setSelectedBookingId(String(initialBooking.id))
          setSelectedDate(initialBooking.travelDate)
          setCurrentMonth(fromDateKey(initialBooking.travelDate))
        }
      } catch (error) {
        console.error('Failed to load bookings:', error)
        setErrorMessage(error.message || 'Unable to load bookings.')
      } finally {
        setLoading(false)
      }
    }

    loadBookings()
  }, [isReady])

  const calendarDays = useMemo(() => getCalendarDays(currentMonth), [currentMonth])
  const bookingsByDate = useMemo(
    () =>
      bookings.reduce((grouped, booking) => {
        grouped[booking.travelDate] = [...(grouped[booking.travelDate] || []), booking]
        return grouped
      }, {}),
    [bookings]
  )
  const selectedBooking = bookings.find(
    (booking) => String(booking.id) === selectedBookingId
  )

  const selectDate = (key) => {
    setSelectedDate(key)
    const booking = bookingsByDate[key]?.[0]
    setSelectedBookingId(booking ? String(booking.id) : '')
  }

  if (!isReady) {
    return (
      <div className="flex min-h-[calc(100vh-5rem)] items-center justify-center bg-slate-50">
        <Spin size="large" />
      </div>
    )
  }

  return (
    <div className="min-h-[calc(100vh-5rem)] bg-slate-50 px-3 py-5 text-slate-900 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1500px]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold">Booking Calendar</h1>
            <p className="mt-1 text-sm text-slate-600">View scheduled tours and booking details.</p>
          </div>
          <div className="flex gap-2">
            <Button onClick={() => router.push('/dashboard/booking')}>Create Booking</Button>
            <Button onClick={() => router.push('/dashboard')}>Dashboard</Button>
          </div>
        </div>

        {errorMessage ? (
          <Alert className="mb-4" type="error" showIcon title={errorMessage} />
        ) : null}

        <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
          <Card className="overflow-hidden shadow-sm" styles={{ body: { padding: 0 } }}>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
              <div className="flex items-center gap-2">
                <Button
                  aria-label="Previous month"
                  onClick={() =>
                    setCurrentMonth(
                      (month) => new Date(month.getFullYear(), month.getMonth() - 1, 1)
                    )
                  }
                >
                  ‹
                </Button>
                <h2 className="min-w-36 text-center text-base font-semibold">
                  {currentMonth.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
                </h2>
                <Button
                  aria-label="Next month"
                  onClick={() =>
                    setCurrentMonth(
                      (month) => new Date(month.getFullYear(), month.getMonth() + 1, 1)
                    )
                  }
                >
                  ›
                </Button>
                <Button
                  onClick={() => {
                    const today = new Date()
                    setCurrentMonth(today)
                    selectDate(toDateKey(today))
                  }}
                >
                  Today
                </Button>
              </div>
              <Tag color="cyan">{bookings.length} bookings</Tag>
            </div>

            <div className="grid grid-cols-7 border-l border-slate-200">
              {WEEKDAYS.map((weekday) => (
                <div
                  key={weekday}
                  className="border-b border-r border-slate-200 bg-slate-50 px-2 py-2 text-center text-xs font-semibold uppercase text-slate-600"
                >
                  {weekday}
                </div>
              ))}
              {calendarDays.map((date) => {
                const key = toDateKey(date)
                const dayBookings = bookingsByDate[key] || []
                const isCurrentMonth = date.getMonth() === currentMonth.getMonth()
                const isSelected = selectedDate === key

                return (
                  <div
                    key={key}
                    className={`min-h-28 border-b border-r border-slate-200 p-1.5 sm:min-h-32 ${
                      isCurrentMonth ? 'bg-white' : 'bg-slate-50 text-slate-400'
                    } ${isSelected ? 'ring-2 ring-inset ring-teal-700' : ''}`}
                  >
                    <button
                      type="button"
                      onClick={() => selectDate(key)}
                      className={`mb-1 flex h-6 w-6 items-center justify-center rounded-full text-xs ${
                        isSelected
                          ? 'bg-teal-800 font-semibold text-white'
                          : 'hover:bg-slate-100'
                      }`}
                    >
                      {date.getDate()}
                    </button>
                    <div className="space-y-1">
                      {dayBookings.slice(0, 3).map((booking) => (
                        <button
                          key={booking.id}
                          type="button"
                          title={`${booking.tourName} (${booking.status})`}
                          onClick={() => {
                            setSelectedBookingId(String(booking.id))
                            setSelectedDate(key)
                          }}
                          className={`block w-full truncate rounded px-1.5 py-1 text-left text-[10px] font-medium ${
                            String(booking.id) === selectedBookingId
                              ? 'bg-teal-800 text-white'
                              : booking.status === 'confirmed'
                                ? 'bg-teal-100 text-teal-900'
                                : 'bg-amber-100 text-amber-900'
                          }`}
                        >
                          #{booking.id} · {booking.tourName}
                        </button>
                      ))}
                      {dayBookings.length > 3 ? (
                        <span className="block px-1 text-[10px] text-slate-600">
                          +{dayBookings.length - 3} more
                        </span>
                      ) : null}
                    </div>
                  </div>
                )
              })}
            </div>

            {loading ? (
              <div className="flex justify-center border-t border-slate-200 p-4">
                <Spin size="small" />
              </div>
            ) : null}
          </Card>

          <Card className="min-h-[480px] shadow-sm" styles={{ body: { padding: 20 } }}>
            {selectedBooking ? (
              <>
                <div className="mb-4 flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-teal-800">
                      Booking #{selectedBooking.id}
                    </p>
                    <h2 className="mt-2 text-lg font-semibold leading-6">
                      {selectedBooking.tourName}
                    </h2>
                  </div>
                  <Button
                    type="text"
                    aria-label="Close booking details"
                    onClick={() => setSelectedBookingId('')}
                  >
                    ×
                  </Button>
                </div>

                <div className="mb-5 flex flex-wrap gap-2">
                  <Tag color={selectedBooking.status === 'confirmed' ? 'cyan' : 'orange'}>
                    {selectedBooking.status === 'confirmed' ? 'Confirmed' : 'Pending Ops'}
                  </Tag>
                  <Tag>{selectedBooking.category}</Tag>
                </div>

                <div className="space-y-4 border-t border-slate-200 pt-4 text-sm">
                  <div>
                    <p className="text-xs font-medium uppercase text-slate-500">Travel date</p>
                    <p className="mt-1 font-medium">{formatDate(selectedBooking.travelDate)}</p>
                  </div>
                  <div>
                    <p className="text-xs font-medium uppercase text-slate-500">Party</p>
                    <p className="mt-1 font-medium">
                      {selectedBooking.adults} Adults
                      {selectedBooking.children > 0
                        ? `, ${selectedBooking.children} Children`
                        : ''}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium uppercase text-slate-500">Duration</p>
                    <p className="mt-1 font-medium">{selectedBooking.duration}</p>
                  </div>
                  <div>
                    <p className="text-xs font-medium uppercase text-slate-500">Booking value</p>
                    <p className="mt-1 font-semibold">
                      {selectedBooking.currency} {formatMoney(selectedBooking.totalEstimate)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium uppercase text-slate-500">Confirmation</p>
                    <p className="mt-1 font-medium">{selectedBooking.confirmation}</p>
                  </div>
                </div>

                <div className="mt-6 border-t border-slate-200 pt-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                    Tour details
                  </p>
                  <p className="mt-2 text-sm leading-5 text-slate-700">
                    {selectedBooking.description}
                  </p>
                </div>

                <Button
                  type="primary"
                  block
                  className="mt-6"
                  onClick={() => router.push('/dashboard/booking')}
                >
                  Create another booking
                </Button>
              </>
            ) : loading ? (
              <div className="flex h-80 items-center justify-center">
                <Spin />
              </div>
            ) : (
              <Empty
                className="py-16"
                description={
                  bookings.length
                    ? 'Select a booking from the calendar to see its details.'
                    : 'No bookings yet.'
                }
              />
            )}
          </Card>
        </div>
      </div>
    </div>
  )
}

export default BookingCalendarPage

'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Alert,
  App,
  Button,
  Card,
  Checkbox,
  ConfigProvider,
  Drawer,
  Empty,
  Form,
  Input,
  InputNumber,
  Popconfirm,
  Segmented,
  Select,
  Space,
  Spin,
  Table,
  Tag,
  Typography,
  Upload,
} from 'antd'

const { Paragraph, Title } = Typography

const VISUAL_STYLES = {
  desert: 'from-amber-200 via-orange-300 to-rose-300',
  city: 'from-sky-200 via-cyan-300 to-blue-400',
  adventure: 'from-emerald-200 via-teal-300 to-sky-400',
  mountain: 'from-lime-200 via-emerald-300 to-cyan-400',
  helicopter: 'from-cyan-200 via-sky-300 to-indigo-400',
}

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_IMAGE_SIZE_BYTES = 1 * 1024 * 1024
const MIN_IMAGE_WIDTH = 640
const MIN_IMAGE_HEIGHT = 360

const formatPrice = (price) =>
  new Intl.NumberFormat(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(
    Number(price)
  )

const TourPageContent = () => {
  const router = useRouter()
  const { modal } = App.useApp()
  const [form] = Form.useForm()
  const [isReady, setIsReady] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [tours, setTours] = useState([])
  const [options, setOptions] = useState({
    categories: [],
    confirmations: [],
    currencies: [],
    visuals: [],
  })
  const [selectedIds, setSelectedIds] = useState([])
  const [view, setView] = useState('table')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editingTour, setEditingTour] = useState(null)
  const [imageFileList, setImageFileList] = useState([])
  const [imageError, setImageError] = useState('')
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
      if (parsedUser.role !== 'admin') {
        router.replace('/dashboard')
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

    const fetchTours = async () => {
      setLoading(true)
      setErrorMessage('')
      try {
        const response = await fetch('/api/tours')
        const data = await response.json()
        if (!response.ok || !Array.isArray(data.tours) || !data.options) {
          throw new Error(data.message || 'Unable to load tours.')
        }
        setTours(data.tours)
        setOptions(data.options)
      } catch (error) {
        console.error('Failed to fetch tours:', error)
        setErrorMessage(error.message || 'Unable to load tours.')
      } finally {
        setLoading(false)
      }
    }

    fetchTours()
  }, [isReady])

  const openCreateDrawer = () => {
    setErrorMessage('')
    setImageFileList([])
    setImageError('')
    setEditingTour(null)
    form.resetFields()
    form.setFieldsValue({
      category: null,
      currency: 'AED',
      confirmation: null,
      visual: null,
    })
    setDrawerOpen(true)
  }

  const openEditDrawer = (tour) => {
    setErrorMessage('')
    setImageFileList([])
    setImageError('')
    setEditingTour(tour)
    form.resetFields()
    form.setFieldsValue({
      name: tour.name,
      category: tour.category,
      duration: tour.duration,
      description: tour.description,
      price: Number(tour.price),
      currency: tour.currency,
      confirmation: tour.confirmation,
      visual: tour.visual,
    })
    setDrawerOpen(true)
  }

  const closeCreateDrawer = () => {
    setDrawerOpen(false)
    setEditingTour(null)
    setImageFileList([])
    setImageError('')
    form.resetFields()
  }

  const validateTourImage = async (file) => {
    const rejectImage = (message) => {
      setImageFileList([])
      setImageError(message)
      return Upload.LIST_IGNORE
    }

    const extension = file.name.split('.').pop()?.toLowerCase()
    const allowedExtensions = ['jpg', 'jpeg', 'png', 'webp']
    if (
      !ALLOWED_IMAGE_TYPES.includes(file.type) &&
      !allowedExtensions.includes(extension)
    ) {
      return rejectImage('Choose a JPG, PNG, or WebP image.')
    }

    if (file.size >= MAX_IMAGE_SIZE_BYTES) {
      return rejectImage('Image file size must be less than 1 MB.')
    }

    try {
      const dimensions = await new Promise((resolve, reject) => {
        const image = new window.Image()
        const imageUrl = URL.createObjectURL(file)
        image.onload = () => {
          URL.revokeObjectURL(imageUrl)
          resolve({ width: image.naturalWidth, height: image.naturalHeight })
        }
        image.onerror = () => {
          URL.revokeObjectURL(imageUrl)
          reject(new Error('Invalid image file.'))
        }
        image.src = imageUrl
      })

      if (dimensions.width < MIN_IMAGE_WIDTH || dimensions.height < MIN_IMAGE_HEIGHT) {
        return rejectImage(
          `Image dimensions must be at least ${MIN_IMAGE_WIDTH} × ${MIN_IMAGE_HEIGHT} pixels.`
        )
      }
    } catch {
      return rejectImage('The selected file could not be read as an image.')
    }

    setImageError('')
    return false
  }

  const saveTour = async (values) => {
    const isEditing = Boolean(editingTour)
    setSaving(true)
    setErrorMessage('')
    try {
      const response = await fetch('/api/tours', {
        method: isEditing ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          isEditing ? { ...values, id: editingTour.id } : values
        ),
      })
      const data = await response.json()
      if (!response.ok || !data.success || !data.tour) {
        throw new Error(data.message || `Unable to ${isEditing ? 'update' : 'create'} the tour.`)
      }

      setTours((currentTours) =>
        isEditing
          ? currentTours.map((tour) => (tour.id === data.tour.id ? data.tour : tour))
          : [data.tour, ...currentTours]
      )
      closeCreateDrawer()
      modal.success({
        title: isEditing ? 'Tour updated' : 'Tour saved',
        content: isEditing ? 'Tour updated successfully.' : 'Tour created successfully.',
      })
    } catch (error) {
      console.error(`Failed to ${isEditing ? 'update' : 'create'} tour:`, error)
      modal.error({
        title: `Unable to ${isEditing ? 'update' : 'save'} tour`,
        content: error.message || `Unable to ${isEditing ? 'update' : 'create'} the tour.`,
      })
    } finally {
      setSaving(false)
    }
  }

  const deleteSelectedTours = async () => {
    setDeleting(true)
    setErrorMessage('')
    try {
      const response = await fetch('/api/tours', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedIds }),
      })
      const data = await response.json()
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Unable to delete selected tours.')
      }

      const deletedIds = new Set(data.deletedIds)
      setTours((currentTours) => currentTours.filter((tour) => !deletedIds.has(tour.id)))
      setSelectedIds([])
      if (deletedIds.size) {
        modal.success({
          title: deletedIds.size === 1 ? 'Tour deleted' : 'Tours deleted',
          content: `${deletedIds.size} tour${deletedIds.size === 1 ? '' : 's'} deleted successfully.`,
        })
      } else {
        modal.info({
          title: 'No tours deleted',
          content: 'The selected tours were not found.',
        })
      }
    } catch (error) {
      console.error('Failed to delete tours:', error)
      modal.error({
        title: 'Unable to delete tours',
        content: error.message || 'Unable to delete selected tours.',
      })
    } finally {
      setDeleting(false)
    }
  }

  const columns = [
    // { title: 'ID', dataIndex: 'id', key: 'id', width: 75 },
    {
      title: 'Name',
      dataIndex: 'name',
      key: 'name',
      render: (_, tour) => (
        <a
          href="#edit-tour"
          className="font-semibold text-teal-700 hover:underline"
          onClick={(event) => {
            event.preventDefault()
            openEditDrawer(tour)
          }}
        >
          {tour.name}
        </a>
      ),
    },
    {
      title: 'Category',
      dataIndex: 'category',
      key: 'category',
      render: (category) => <Tag color="cyan">{category}</Tag>,
    },
    { title: 'Duration', dataIndex: 'duration', key: 'duration' },
    {
      title: 'Description',
      dataIndex: 'description',
      key: 'description',
      render: (description) => <span className="line-clamp-2">{description}</span>,
    },
    {
      title: 'Price',
      key: 'price',
      render: (_, tour) => `${tour.currency} ${formatPrice(tour.price)}`,
    },
    { title: 'Confirmation', dataIndex: 'confirmation', key: 'confirmation' },
    {
      title: 'Visual',
      dataIndex: 'visual',
      key: 'visual',
      render: (visual) => <span className="line-clamp-2">{visual}</span>,
    },
  ]

  if (!isReady) {
    return (
      <div className="flex min-h-[calc(100vh-5rem)] items-center justify-center bg-surface">
        <Spin size="large" />
      </div>
    )
  }

  return (
    <>
      <div className="min-h-[calc(100vh-5rem)] bg-surface px-4 py-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <Title level={2} style={{ marginBottom: 0 }}>Tours</Title>
              <Paragraph style={{ margin: '6px 0 0', color: '#64748b' }}>
                Manage your tour packages.
              </Paragraph>
            </div>
            <Space wrap>
              <Popconfirm
                title="Delete selected tours?"
                description="This action cannot be undone."
                okText="Delete"
                cancelText="Cancel"
                okButtonProps={{ danger: true, loading: deleting }}
                onConfirm={deleteSelectedTours}
                disabled={selectedIds.length === 0 || deleting}
              >
                <Button
                  size="small"
                  danger
                  disabled={selectedIds.length === 0 || deleting}
                >
                  Delete Selected{selectedIds.length ? ` (${selectedIds.length})` : ''}
                </Button>
              </Popconfirm>
              <Button size="small" type="primary" onClick={openCreateDrawer}>
                Create Tour
              </Button>
              <Button size="small" onClick={() => router.push('/dashboard')}>Back to Dashboard</Button>
            </Space>
          </div>

          {errorMessage ? (
            <Alert className="mb-4" type="error" showIcon title={errorMessage} />
          ) : null}

          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <Segmented
              size="small"
              value={view}
              onChange={setView}
              options={[
                { label: 'Table', value: 'table' },
                { label: 'Card', value: 'card' },
              ]}
            />
          </div>

          {view === 'table' ? (
            <Card className="shadow-soft" styles={{ body: { padding: 0 } }}>
              <Table
                rowKey="id"
                size="small"
                columns={columns}
                dataSource={tours}
                loading={loading}
                rowSelection={{
                  selectedRowKeys: selectedIds,
                  onChange: (keys) => setSelectedIds(keys),
                }}
                locale={{ emptyText: <Empty description="No tours created yet." /> }}
                pagination={{
                  pageSize: 10,
                  showTotal: (total) => `Total ${total} records`,
                }}
                scroll={{ x: true }}
              />
            </Card>
          ) : loading ? (
            <div className="flex min-h-64 items-center justify-center"><Spin size="large" /></div>
          ) : tours.length === 0 ? (
            <Card><Empty description="No tours created yet." /></Card>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {tours.map((tour) => {
                const isSelected = selectedIds.includes(tour.id)
                return (
                  <Card
                    key={tour.id}
                    className={`shadow-soft ${isSelected ? 'border-teal-700 ring-1 ring-teal-700' : ''}`}
                    styles={{ body: { padding: 16 } }}
                  >
                    <div className="mb-3 flex items-start justify-between gap-3">
                      <Tag color="cyan">{tour.category}</Tag>
                      <Checkbox
                        checked={isSelected}
                        aria-label={`Select ${tour.name}`}
                        onChange={(event) =>
                          setSelectedIds((ids) =>
                            event.target.checked
                              ? [...ids, tour.id]
                              : ids.filter((id) => id !== tour.id)
                          )
                        }
                      />
                    </div>
                    <div
                      className={`mb-3 flex h-28 items-center justify-center rounded-lg bg-gradient-to-br ${
                        VISUAL_STYLES[tour.visual] || 'from-slate-200 to-slate-400'
                      }`}
                    >
                      <span className="text-sm font-semibold text-slate-800">{tour.visual}</span>
                    </div>
                    <h2 className="text-base font-semibold">
                      <a
                        href="#edit-tour"
                        className="text-teal-700 hover:underline"
                        onClick={(event) => {
                          event.preventDefault()
                          openEditDrawer(tour)
                        }}
                      >
                        {tour.name}
                      </a>
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">{tour.duration}</p>
                    <p className="mt-3 min-h-10 text-sm text-slate-600">{tour.description}</p>
                    <div className="mt-4 flex items-center justify-between gap-2">
                      <span className="font-semibold text-teal-800">
                        {tour.currency} {formatPrice(tour.price)}
                      </span>
                      <Tag>{tour.confirmation}</Tag>
                    </div>
                    <p className="mt-3 text-xs text-slate-400">Tour #{tour.id}</p>
                  </Card>
                )
              })}
            </div>
          )}
        </div>
      </div>

      <Drawer
        title={editingTour ? 'Edit Tour' : 'Create Tour'}
        placement="top"
        size="80vh"
        open={drawerOpen}
        onClose={closeCreateDrawer}
        destroyOnHidden={false}
        footer={
          <div className="flex justify-end gap-2">
            <Button onClick={closeCreateDrawer}>Close</Button>
            <Button type="primary" htmlType="submit" form="create-tour-form" loading={saving}>
              {editingTour ? 'Save Changes' : 'Save'}
            </Button>
          </div>
        }
      >
        <Form
          id="create-tour-form"
          form={form}
          layout="vertical"
          onFinish={saveTour}
          className="mx-auto max-w-8xl"
        >
          <div className="grid gap-x-5 md:grid-cols-2 lg:grid-cols-3">
            <Form.Item
              label="Name"
              name="name"
              rules={[{ required: true, whitespace: true, message: 'Enter a tour name.' }]}
            >
              <Input maxLength={160} placeholder="Tour name" />
            </Form.Item>
            <Form.Item
              label="Category"
              name="category"
              rules={[{ required: true, message: 'Select a category.' }]}
            >
              <Select
                placeholder="Select category"
                options={options.categories.map((category) => ({
                  value: category,
                  label: category,
                }))}
              />
            </Form.Item>
            <Form.Item
              label="Duration"
              name="duration"
              rules={[{ required: true, whitespace: true, message: 'Enter a duration.' }]}
            >
              <Input maxLength={120} placeholder="e.g. Full-Day Eco Tour" />
            </Form.Item>
            <Form.Item label="Price and currency" required>
              <Space.Compact block>
                <Form.Item
                  name="price"
                  noStyle
                  rules={[{ required: true, type: 'number', min: 0, message: 'Enter a price.' }]}
                >
                  <InputNumber
                    min={0}
                    precision={2}
                    step={100}
                    placeholder="Price"
                    style={{ width: '65%' }}
                  />
                </Form.Item>
                <Form.Item
                  name="currency"
                  noStyle
                  rules={[{ required: true, message: 'Select a currency.' }]}
                >
                  <Select
                    style={{ width: '35%', minWidth: 96 }}
                    options={options.currencies.map((currency) => ({
                      value: currency,
                      label: currency,
                    }))}
                  />
                </Form.Item>
              </Space.Compact>
            </Form.Item>
            <Form.Item
              label="Confirmation"
              name="confirmation"
              rules={[{ required: true, message: 'Select a confirmation type.' }]}
            >
              <Select
                placeholder="Select confirmation"
                options={options.confirmations.map((confirmation) => ({
                  value: confirmation,
                  label: confirmation,
                }))}
              />
            </Form.Item>
            <Form.Item
              label="Visual"
              name="visual"
              rules={[{ required: true, message: 'Select a visual.' }]}
            >
              <Select
                placeholder="Select a visual"
                options={options.visuals}
              />
            </Form.Item>
            <div className="md:col-span-2 lg:col-span-3 grid gap-x-5 md:grid-cols-2">
              <Form.Item
                label="Description"
                name="description"
                rules={[{ required: true, whitespace: true, message: 'Enter a description.' }]}
              >
                <Input.TextArea
                  maxLength={4000}
                  showCount
                  autoSize={{ minRows: 3, maxRows: 5 }}
                  placeholder="Describe this tour package"
                />
              </Form.Item>
              <Form.Item label="Tour image (optional)">
                <Upload
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  listType="picture-card"
                  maxCount={1}
                  fileList={imageFileList}
                  beforeUpload={validateTourImage}
                  onChange={({ fileList }) => {
                    setImageFileList(fileList.slice(-1))
                    setImageError('')
                  }}
                >
                  {imageFileList.length === 0 ? <Button>+</Button> : null}
                </Upload>
                {imageError ? (
                  <Alert className="mt-2" type="error" showIcon title={imageError} />
                ) : null}
                <p className="mt-1 text-xs text-slate-500">
                  Optional preview only. JPG, PNG, or WebP; less than 1 MB; minimum 640 × 360 px. The image is not uploaded or saved.
                </p>
              </Form.Item>
            </div>
          </div>
        </Form>
      </Drawer>
    </>
  )
}

const TourPage = () => (
  <ConfigProvider
    componentSize="large"
    theme={{
      token: {
        colorPrimary: '#0f766e',
        borderRadius: 10,
        controlHeight: 44,
        controlHeightLG: 48,
      },
      components: {
        Segmented: {
          itemSelectedBg: '#000000',
          itemSelectedColor: '#ffffff',
        },
      },
    }}
  >
    <App>
      <TourPageContent />
    </App>
  </ConfigProvider>
)

export default TourPage

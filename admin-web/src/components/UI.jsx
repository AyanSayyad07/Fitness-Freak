import { useEffect } from 'react'
import {
  AlertCircleIcon,
  CheckCircleIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CloseIcon,
  SearchIcon,
} from './Icons'

export function PageHeader({ eyebrow, title, subtitle, meta, actions }) {
  return (
    <div className="ff-page-header">
      <div className="ff-page-header-copy">
        {eyebrow && <span className="ff-eyebrow">{eyebrow}</span>}
        <h2>{title}</h2>
        {subtitle && <p>{subtitle}</p>}
        {meta && <div className="ff-page-header-meta">{meta}</div>}
      </div>
      {actions && <div className="ff-page-header-actions">{actions}</div>}
    </div>
  )
}

export function StatCard({
  label,
  value,
  description,
  icon,
  tone = 'blue',
  featured = false,
  badge,
  onClick,
}) {
  const Tag = onClick ? 'button' : 'div'
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`ff-stat-card ${featured ? 'is-featured' : ''} ${onClick ? 'is-clickable' : ''}`}
    >
      <div className="ff-stat-card-top">
        <span className={`ff-stat-icon tone-${tone}`}>{icon}</span>
        {badge && <span className={`ff-stat-pill tone-${badge.tone || 'neutral'}`}>{badge.text}</span>}
      </div>
      <div className="ff-stat-card-body">
        <span className="ff-stat-label">{label}</span>
        <strong className="ff-stat-value">{value ?? 0}</strong>
        {description && <small className="ff-stat-desc">{description}</small>}
      </div>
    </Tag>
  )
}

export function Card({
  title,
  subtitle,
  eyebrow,
  action,
  headerRight,
  children,
  className = '',
  noPadding = false,
}) {
  return (
    <section className={`ff-card ${className}`}>
      {(title || subtitle || action || headerRight) && (
        <div className="ff-card-header">
          <div className="ff-card-heading">
            {eyebrow && <span className="ff-eyebrow">{eyebrow}</span>}
            {title && <h3>{title}</h3>}
            {subtitle && <p>{subtitle}</p>}
          </div>
          {(headerRight || action) && (
            <div className="ff-card-header-right">
              {headerRight}
              {action}
            </div>
          )}
        </div>
      )}
      <div className={noPadding ? 'ff-card-body flush' : 'ff-card-body'}>
        {children}
      </div>
    </section>
  )
}

const STATUS_TONE_MAP = {
  ACTIVE: 'success',
  COMPLETED: 'success',
  CONVERTED: 'success',
  CONFIRMED: 'success',
  ATTENDED: 'success',
  SENT: 'success',
  READ: 'info',
  SCHEDULED: 'info',
  BOOKED: 'info',
  NEW: 'info',
  FOLLOW_UP: 'purple',
  PENDING: 'warning',
  CONTACTED: 'warning',
  NO_SHOW: 'warning',
  UNREAD: 'warning',
  EXPIRED: 'danger',
  CANCELLED: 'danger',
  CANCELED: 'danger',
  INACTIVE: 'danger',
  LOST: 'danger',
  FAILED: 'danger',
  REFUNDED: 'neutral',
}

export function StatusBadge({ status, label }) {
  const key = String(status || 'UNKNOWN').toUpperCase()
  const tone = STATUS_TONE_MAP[key] || 'neutral'
  const text = label || key.replaceAll('_', ' ')
  return (
    <span className={`ff-badge tone-${tone}`}>
      <span className="ff-badge-dot" aria-hidden="true" />
      {text}
    </span>
  )
}

export function SearchInput({
  value,
  onChange,
  placeholder = 'Search...',
  id,
  ariaLabel,
  autoFocus = false,
}) {
  return (
    <div className="ff-search-input">
      <SearchIcon size={16} className="ff-search-icon" />
      <input
        id={id}
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel || placeholder}
        autoFocus={autoFocus}
      />
      {value && (
        <button
          type="button"
          className="ff-search-clear"
          onClick={() => onChange('')}
          aria-label="Clear search"
        >
          <CloseIcon size={13} />
        </button>
      )}
    </div>
  )
}

export function FilterPills({ options, value, onChange }) {
  return (
    <div className="ff-filter-pills" role="tablist">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="tab"
          aria-selected={value === option.value}
          className={`ff-filter-pill ${value === option.value ? 'is-active' : ''}`}
          onClick={() => onChange(option.value)}
        >
          <span>{option.label}</span>
          {option.count !== undefined && (
            <span className="ff-filter-pill-count">{option.count}</span>
          )}
        </button>
      ))}
    </div>
  )
}

export function Pagination({
  currentPage,
  totalItems,
  pageSize = 10,
  onPageChange,
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))
  if (totalItems <= pageSize) return null

  const start = (currentPage - 1) * pageSize + 1
  const end = Math.min(totalItems, currentPage * pageSize)

  return (
    <div className="ff-pagination">
      <span className="ff-pagination-summary">
        Showing <strong>{start}–{end}</strong> of <strong>{totalItems}</strong>
      </span>
      <div className="ff-pagination-controls">
        <button
          type="button"
          className="ff-btn ff-btn-ghost ff-btn-sm"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage <= 1}
          aria-label="Previous page"
        >
          <ChevronLeftIcon size={15} />
          Prev
        </button>
        <span className="ff-pagination-page">
          Page {currentPage} of {totalPages}
        </span>
        <button
          type="button"
          className="ff-btn ff-btn-ghost ff-btn-sm"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage >= totalPages}
          aria-label="Next page"
        >
          Next
          <ChevronRightIcon size={15} />
        </button>
      </div>
    </div>
  )
}

export function AlertBanner({ type = 'info', title, message, onDismiss, action }) {
  if (!message) return null
  return (
    <div className={`ff-alert tone-${type}`} role={type === 'error' ? 'alert' : 'status'}>
      <span className="ff-alert-icon">
        {type === 'success' ? <CheckCircleIcon size={17} /> : <AlertCircleIcon size={17} />}
      </span>
      <div className="ff-alert-content">
        {title && <strong>{title}</strong>}
        <span>{message}</span>
      </div>
      {action}
      {onDismiss && (
        <button
          type="button"
          className="ff-alert-close"
          onClick={onDismiss}
          aria-label="Dismiss message"
        >
          <CloseIcon size={14} />
        </button>
      )}
    </div>
  )
}

export function EmptyState({ icon, title, description, action }) {
  return (
    <div className="ff-empty-state">
      {icon && <div className="ff-empty-icon">{icon}</div>}
      <strong>{title}</strong>
      {description && <p>{description}</p>}
      {action && <div className="ff-empty-action">{action}</div>}
    </div>
  )
}

export function LoadingState({ message = 'Loading...', rows = 3 }) {
  return (
    <div className="ff-loading-state" role="status" aria-live="polite">
      <div className="ff-loading-header">
        <span className="ff-spinner" />
        <span>{message}</span>
      </div>
      <div className="ff-skeleton-stack">
        {Array.from({ length: rows }).map((_, index) => (
          <div key={index} className="ff-skeleton-row" />
        ))}
      </div>
    </div>
  )
}

export function ErrorState({ title = 'Unable to load data', message, onRetry }) {
  return (
    <div className="ff-error-state" role="alert">
      <div className="ff-error-icon">
        <AlertCircleIcon size={22} />
      </div>
      <strong>{title}</strong>
      {message && <p>{message}</p>}
      {onRetry && (
        <button type="button" className="ff-btn ff-btn-secondary" onClick={onRetry}>
          Try Again
        </button>
      )}
    </div>
  )
}

export function Modal({
  open,
  onClose,
  eyebrow,
  title,
  subtitle,
  children,
  size = 'md',
  busy = false,
}) {
  useEffect(() => {
    if (!open) return undefined
    function onKeyDown(event) {
      if (event.key === 'Escape' && !busy) {
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, busy, onClose])

  if (!open) return null

  return (
    <div
      className="ff-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) {
          onClose()
        }
      }}
    >
      <div className={`ff-modal size-${size}`}>
        <div className="ff-modal-header">
          <div>
            {eyebrow && <span className="ff-eyebrow">{eyebrow}</span>}
            <h3>{title}</h3>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button
            type="button"
            className="ff-icon-btn"
            onClick={onClose}
            disabled={busy}
            aria-label="Close modal"
          >
            <CloseIcon size={18} />
          </button>
        </div>
        <div className="ff-modal-body">{children}</div>
      </div>
    </div>
  )
}

export function Drawer({
  open,
  onClose,
  eyebrow,
  title,
  subtitle,
  children,
  footer,
}) {
  useEffect(() => {
    if (!open) return undefined
    function onKeyDown(event) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className="ff-drawer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <aside className="ff-drawer">
        <div className="ff-drawer-header">
          <div>
            {eyebrow && <span className="ff-eyebrow">{eyebrow}</span>}
            <h3>{title}</h3>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button
            type="button"
            className="ff-icon-btn"
            onClick={onClose}
            aria-label="Close details"
          >
            <CloseIcon size={18} />
          </button>
        </div>
        <div className="ff-drawer-body">{children}</div>
        {footer && <div className="ff-drawer-footer">{footer}</div>}
      </aside>
    </div>
  )
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'danger',
  loading = false,
  onConfirm,
  onCancel,
}) {
  return (
    <Modal
      open={open}
      onClose={onCancel}
      eyebrow="CONFIRM ACTION"
      title={title}
      size="sm"
      busy={loading}
    >
      <p className="ff-confirm-message">{message}</p>
      <div className="ff-modal-actions">
        <button
          type="button"
          className="ff-btn ff-btn-ghost"
          onClick={onCancel}
          disabled={loading}
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          className={`ff-btn ${tone === 'danger' ? 'ff-btn-danger' : 'ff-btn-primary'}`}
          onClick={onConfirm}
          disabled={loading}
        >
          {loading ? 'Please wait...' : confirmLabel}
        </button>
      </div>
    </Modal>
  )
}

export function ToastContainer({ toasts, onDismiss }) {
  if (!toasts || toasts.length === 0) return null

  return (
    <div className="ff-toast-stack" aria-live="polite" aria-atomic="true">
      {toasts.map((toast) => (
        <div key={toast.id} className={`ff-toast tone-${toast.type || 'info'}`}>
          <span className="ff-toast-icon">
            {toast.type === 'success' ? (
              <CheckCircleIcon size={17} />
            ) : (
              <AlertCircleIcon size={17} />
            )}
          </span>
          <div className="ff-toast-copy">
            {toast.title && <strong>{toast.title}</strong>}
            <span>{toast.message}</span>
          </div>
          <button
            type="button"
            className="ff-toast-close"
            onClick={() => onDismiss(toast.id)}
            aria-label="Close notification"
          >
            <CloseIcon size={14} />
          </button>
        </div>
      ))}
    </div>
  )
}

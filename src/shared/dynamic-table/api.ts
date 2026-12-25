import axios from 'axios';
import type { FilterConfig } from '../../components/common';
import apiClient from '../../services/api/apiClient';
import type {
  ApiResponse,
  ColumnMeta,
  DynamicRow,
  FilterMeta,
  ListQuery,
  ListResult,
  Paging,
} from './types';

const DEFAULT_API_ERROR_MESSAGE = 'تعذر إتمام الطلب، يرجى المحاولة مرة أخرى.';
const DEFAULT_NETWORK_ERROR_MESSAGE =
  'تعذر الاتصال بالخادم، يرجى التحقق من الاتصال والمحاولة مرة أخرى.';
const DEFAULT_TIMEOUT_ERROR_MESSAGE =
  'انتهت مهلة الاتصال بالخادم، يرجى المحاولة مرة أخرى.';

const HTML_BODY_PATTERN = /^\s*(?:<!doctype\s+html|<html[\s>]|<head[\s>]|<body[\s>])/i;
const ISO_OFFSET_PATTERN = /[+-]\d{2}:\d{2}$/;
const DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isExplicitApiFailureBody(payload: unknown): boolean {
  return isRecord(payload) && payload.success === false;
}

function extractMessageFromPayload(payload: unknown): string | null {
  if (typeof payload === 'string') {
    const trimmed = payload.trim();
    if (
      trimmed.length > 0 &&
      trimmed.length <= 400 &&
      !HTML_BODY_PATTERN.test(trimmed)
    ) {
      return trimmed;
    }
    return null;
  }

  if (!isRecord(payload)) {
    return null;
  }

  if (typeof payload.messages === 'string' && payload.messages.trim().length > 0) {
    return payload.messages.trim();
  }

  if (Array.isArray(payload.messages)) {
    const joined = payload.messages
      .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
      .map((item) => item.trim())
      .join(' — ');
    if (joined.length > 0) {
      return joined;
    }
  }

  if (typeof payload.message === 'string' && payload.message.trim().length > 0) {
    return payload.message.trim();
  }

  if (typeof payload.error === 'string' && payload.error.trim().length > 0) {
    return payload.error.trim();
  }

  if (typeof payload.title === 'string' && payload.title.trim().length > 0) {
    return payload.title.trim();
  }

  if (Array.isArray(payload.errors)) {
    const joined = payload.errors
      .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
      .map((item) => item.trim())
      .join(' — ');
    if (joined.length > 0) {
      return joined;
    }
  }

  return null;
}

export function createDefaultListQuery(
  overrides?: Partial<ListQuery>,
): ListQuery {
  return {
    page: 0,
    size: 10,
    sortBy: 'createdAt',
    direction: 'desc',
    search: '',
    filters: {},
    ...overrides,
    ...(overrides?.filters ? { filters: { ...overrides.filters } } : {}),
  };
}

export function isRequestCanceledError(err: unknown): boolean {
  if (axios.isCancel(err)) {
    return true;
  }

  if (axios.isAxiosError(err) && err.code === 'ERR_CANCELED') {
    return true;
  }

  if (err instanceof Error && (err.name === 'AbortError' || err.name === 'CanceledError')) {
    return true;
  }

  return false;
}

export function extractApiError(
  err: unknown,
  fallbackMessage = DEFAULT_API_ERROR_MESSAGE,
): string {
  if (axios.isAxiosError(err)) {
    if (err.response) {
      const payloadMessage = extractMessageFromPayload(err.response.data);
      if (payloadMessage) {
        return payloadMessage;
      }

      if (typeof err.response.status === 'number' && err.response.status > 0) {
        return `${fallbackMessage} (HTTP ${err.response.status})`;
      }

      return fallbackMessage;
    }

    if (err.code === 'ECONNABORTED' || err.code === 'ETIMEDOUT') {
      return DEFAULT_TIMEOUT_ERROR_MESSAGE;
    }

    return fallbackMessage === DEFAULT_API_ERROR_MESSAGE
      ? DEFAULT_NETWORK_ERROR_MESSAGE
      : fallbackMessage;
  }

  if (isRecord(err)) {
    const payloadMessage = extractMessageFromPayload(err);
    if (payloadMessage) {
      return payloadMessage;
    }
  }

  if (err instanceof Error && err.message.trim().length > 0) {
    return err.message.trim();
  }

  if (typeof err === 'string' && err.trim().length > 0) {
    return err.trim();
  }

  return fallbackMessage;
}

export function isBackendUnavailableError(err: unknown): boolean {
  if (isRequestCanceledError(err)) {
    return false;
  }

  if (!axios.isAxiosError(err)) {
    return false;
  }

  if (!err.response) {
    return true;
  }

  // If the backend returned its structured API error envelope (`success: false`),
  // the endpoint is reachable and returned a real business/validation error.
  if (isExplicitApiFailureBody(err.response.data)) {
    return false;
  }

  const status = err.response.status;
  return (
    status === 502 ||
    status === 503 ||
    status === 504 ||
    status === 404 ||
    status === 405 ||
    status === 501
  );
}

export function unwrapApiResponse<T>(
  body: unknown,
  fallbackError = DEFAULT_API_ERROR_MESSAGE,
): T {
  if (!isRecord(body)) {
    throw new Error(fallbackError);
  }

  if (body.success !== true) {
    const message = extractMessageFromPayload(body);
    throw new Error(message ?? fallbackError);
  }

  return (body as unknown as ApiResponse<T>).result;
}

function buildListParams(query: ListQuery): Record<string, string | number> {
  const params: Record<string, string | number> = {
    page: Math.max(0, Math.floor(query.page)),
    size: Math.max(1, Math.floor(query.size)),
  };

  const sortBy = query.sortBy.trim();
  if (sortBy.length > 0) {
    params.sortBy = sortBy;
  }

  if (query.direction === 'asc' || query.direction === 'desc') {
    params.direction = query.direction;
  }

  const search = query.search.trim();
  if (search.length > 0) {
    params.search = search;
  }

  for (const [field, rawValue] of Object.entries(query.filters)) {
    const key = field.trim();
    if (!key) {
      continue;
    }

    if (
      key === 'page' ||
      key === 'size' ||
      key === 'sortBy' ||
      key === 'direction' ||
      key === 'search'
    ) {
      continue;
    }

    const trimmedValue = typeof rawValue === 'string' ? rawValue.trim() : '';
    if (trimmedValue.length > 0) {
      params[key] = trimmedValue;
    }
  }

  return params;
}

function normalizePaging(rawPaging: unknown, query: ListQuery, itemCount: number): Paging {
  const pagingRecord = isRecord(rawPaging) ? rawPaging : {};
  const page =
    typeof pagingRecord.page === 'number' && Number.isFinite(pagingRecord.page)
      ? Math.max(0, Math.floor(pagingRecord.page))
      : Math.max(0, Math.floor(query.page));
  const size =
    typeof pagingRecord.size === 'number' && Number.isFinite(pagingRecord.size) && pagingRecord.size > 0
      ? Math.floor(pagingRecord.size)
      : Math.max(1, Math.floor(query.size));
  const totalItems =
    typeof pagingRecord.total_items === 'number' && Number.isFinite(pagingRecord.total_items)
      ? Math.max(0, Math.floor(pagingRecord.total_items))
      : itemCount;
  const totalPages =
    typeof pagingRecord.total_pages === 'number' && Number.isFinite(pagingRecord.total_pages)
      ? Math.max(0, Math.floor(pagingRecord.total_pages))
      : totalItems > 0
        ? Math.ceil(totalItems / size)
        : 0;

  return {
    page,
    size,
    total_items: totalItems,
    total_pages: totalPages,
    has_next:
      typeof pagingRecord.has_next === 'boolean'
        ? pagingRecord.has_next
        : page + 1 < totalPages,
    has_previous:
      typeof pagingRecord.has_previous === 'boolean'
        ? pagingRecord.has_previous
        : page > 0,
  };
}

export async function fetchDynamicList<T extends object = DynamicRow>(
  path: string,
  query: ListQuery,
  signal?: AbortSignal,
): Promise<ListResult<T>> {
  const params = buildListParams(query);
  const response = await apiClient.get<ApiResponse<ListResult<T>>>(path, {
    params,
    signal,
  });

  const rawResult = unwrapApiResponse<ListResult<T>>(
    response.data,
    'تعذر تحميل قائمة البيانات من الخادم.',
  );

  if (!isRecord(rawResult)) {
    throw new Error('استجابة القائمة غير مكتملة من الخادم.');
  }

  const items = Array.isArray(rawResult.items) ? (rawResult.items as T[]) : [];
  const metaData = Array.isArray(rawResult.meta_data)
    ? (rawResult.meta_data as ColumnMeta[])
    : [];
  const filters = Array.isArray(rawResult.filters)
    ? (rawResult.filters as FilterMeta[])
    : [];
  const paging = normalizePaging(rawResult.paging, query, items.length);

  return {
    paging,
    meta_data: metaData,
    filters,
    items,
  };
}

export function getVisibleColumns(metaData: ColumnMeta[]): ColumnMeta[] {
  if (!Array.isArray(metaData)) {
    return [];
  }

  return metaData
    .filter((column) => column.is_public === 1)
    .sort((a, b) => a.order - b.order);
}

export function buildFilterConfigs(filters: FilterMeta[]): FilterConfig[] {
  if (!Array.isArray(filters)) {
    return [];
  }

  return filters.map((filter): FilterConfig => {
    const options = Array.isArray(filter.options) ? filter.options : [];
    if (options.length > 0) {
      return {
        name: filter.field,
        label: filter.label,
        type: 'select',
        placeholder: 'الكل',
        options: options.map((option) => ({
          value: option.value,
          label: option.label,
        })),
      };
    }

    return {
      name: filter.field,
      label: filter.label,
      type: 'text',
      placeholder: filter.label,
    };
  });
}

export function resolveOptionLabel(
  field: string,
  rawValue: unknown,
  filters: FilterMeta[],
): string | null {
  if (rawValue === null || rawValue === undefined || !Array.isArray(filters)) {
    return null;
  }

  const targetValue = String(rawValue);
  const matchingFilter = filters.find((filter) => filter.field === field);
  const matchingOption = matchingFilter?.options?.find(
    (option) => option.value === targetValue,
  );

  return matchingOption?.label ?? null;
}

export function formatIsoWithLocalOffset(input?: Date | string): string {
  let date: Date;

  if (input === undefined) {
    date = new Date();
  } else if (typeof input === 'string') {
    const trimmed = input.trim();
    if (!trimmed) {
      return '';
    }

    if (ISO_OFFSET_PATTERN.test(trimmed)) {
      return trimmed;
    }

    const dateOnlyMatch = DATE_ONLY_PATTERN.exec(trimmed);
    if (dateOnlyMatch) {
      const year = Number(dateOnlyMatch[1]);
      const month = Number(dateOnlyMatch[2]);
      const day = Number(dateOnlyMatch[3]);
      date = new Date(year, month - 1, day, 0, 0, 0);
    } else {
      date = new Date(trimmed);
    }
  } else {
    date = input;
  }

  if (Number.isNaN(date.getTime())) {
    return typeof input === 'string' ? input : '';
  }

  const pad = (value: number): string => String(value).padStart(2, '0');
  const year = date.getFullYear();
  const month = pad(date.getMonth() + 1);
  const day = pad(date.getDate());
  const hours = pad(date.getHours());
  const minutes = pad(date.getMinutes());
  const seconds = pad(date.getSeconds());

  const offsetMinutes = -date.getTimezoneOffset();
  const sign = offsetMinutes >= 0 ? '+' : '-';
  const absOffset = Math.abs(offsetMinutes);
  const offsetHours = pad(Math.floor(absOffset / 60));
  const offsetMins = pad(absOffset % 60);

  return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}${sign}${offsetHours}:${offsetMins}`;
}

function extractReadableObjectLabel(item: unknown): string {
  if (item === null || item === undefined) {
    return '';
  }

  if (typeof item === 'string' || typeof item === 'number' || typeof item === 'boolean') {
    return String(item);
  }

  if (isRecord(item)) {
    const candidateKeys = [
      'label',
      'name',
      'partyName',
      'beneficiaryName',
      'fullName',
      'title',
      'code',
      'partyId',
      'id',
    ];

    for (const key of candidateKeys) {
      const candidate = item[key];
      if (
        typeof candidate === 'string' &&
        candidate.trim().length > 0
      ) {
        return candidate.trim();
      }
      if (typeof candidate === 'number' && Number.isFinite(candidate)) {
        return String(candidate);
      }
    }

    try {
      return JSON.stringify(item);
    } catch {
      return '';
    }
  }

  return String(item);
}

function formatCellValueForCsv(
  rawValue: unknown,
  column: ColumnMeta,
  filters: FilterMeta[],
): string {
  const resolved = resolveOptionLabel(column.secondary_code, rawValue, filters);
  if (resolved !== null) {
    return resolved;
  }

  if (rawValue === null || rawValue === undefined || rawValue === '') {
    return '';
  }

  if (typeof rawValue === 'boolean') {
    return rawValue ? 'نعم' : 'لا';
  }

  if (Array.isArray(rawValue)) {
    return rawValue
      .map((item) => extractReadableObjectLabel(item))
      .filter((label) => label.length > 0)
      .join('، ');
  }

  if (typeof rawValue === 'object') {
    return extractReadableObjectLabel(rawValue);
  }

  return String(rawValue);
}

function escapeCsvCell(value: string): string {
  const escaped = value.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function exportDynamicRowsToCsv<T extends object = DynamicRow>(
  columns: ColumnMeta[],
  rows: T[],
  filters: FilterMeta[],
  filename: string,
): void {
  const visibleColumns = getVisibleColumns(columns);
  if (visibleColumns.length === 0 || typeof document === 'undefined') {
    return;
  }

  const headerLine = visibleColumns
    .map((column) => escapeCsvCell(column.name))
    .join(',');

  const bodyLines = rows.map((row) => {
    const record = row as Record<string, unknown>;
    return visibleColumns
      .map((column) =>
        escapeCsvCell(
          formatCellValueForCsv(record[column.secondary_code], column, filters),
        ),
      )
      .join(',');
  });

  const csvContent = `\uFEFF${[headerLine, ...bodyLines].join('\r\n')}`;
  const normalizedFilename = filename.toLowerCase().endsWith('.csv')
    ? filename
    : `${filename}.csv`;

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const objectUrl = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = normalizedFilename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(objectUrl);
}

export interface DynamicPdfExportOptions {
  title: string;
  subtitle?: string;
  filename?: string;
  search?: string;
  activeFilters?: { label: string; value: string }[];
  totalRecords?: number;
}

const PDF_ISO_DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const PDF_ISO_DATE_TIME_PATTERN =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/;
const PDF_LTR_VALUE_PATTERN = /^[\d\s/+:._-]+$/;

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatIsoDateForPdf(rawValue: string): string | null {
  const dateOnlyMatch = PDF_ISO_DATE_ONLY_PATTERN.exec(rawValue);
  if (dateOnlyMatch) {
    return `${dateOnlyMatch[1]}/${dateOnlyMatch[2]}/${dateOnlyMatch[3]}`;
  }

  if (!PDF_ISO_DATE_TIME_PATTERN.test(rawValue)) {
    return null;
  }

  const parsed = new Date(rawValue);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  const pad = (value: number): string => String(value).padStart(2, '0');
  const year = parsed.getFullYear();
  const month = pad(parsed.getMonth() + 1);
  const day = pad(parsed.getDate());
  const hours = pad(parsed.getHours());
  const minutes = pad(parsed.getMinutes());

  return `${year}/${month}/${day} ${hours}:${minutes}`;
}

function formatCellValueForPdf(
  rawValue: unknown,
  column: ColumnMeta,
  filters: FilterMeta[],
): { text: string; isLtr: boolean } {
  const resolved = resolveOptionLabel(column.secondary_code, rawValue, filters);
  if (resolved !== null) {
    return { text: resolved, isLtr: false };
  }

  if (rawValue === null || rawValue === undefined || rawValue === '') {
    return { text: '—', isLtr: false };
  }

  if (typeof rawValue === 'boolean') {
    return { text: rawValue ? 'نعم' : 'لا', isLtr: false };
  }

  if (Array.isArray(rawValue)) {
    const joined = rawValue
      .map((item) => extractReadableObjectLabel(item))
      .filter((label) => label.length > 0)
      .join('، ');
    return { text: joined || '—', isLtr: false };
  }

  if (typeof rawValue === 'object') {
    const readable = extractReadableObjectLabel(rawValue);
    return { text: readable || '—', isLtr: false };
  }

  if (typeof rawValue === 'string') {
    const trimmed = rawValue.trim();
    if (!trimmed) {
      return { text: '—', isLtr: false };
    }

    const formattedDate = formatIsoDateForPdf(trimmed);
    if (formattedDate !== null) {
      return { text: formattedDate, isLtr: true };
    }

    const isLtr =
      PDF_LTR_VALUE_PATTERN.test(trimmed) ||
      /(?:phone|number|code|date|at|imo)$/i.test(column.secondary_code);
    return { text: trimmed, isLtr };
  }

  return { text: String(rawValue), isLtr: typeof rawValue === 'number' };
}

function buildReportReferenceNumber(now: Date): string {
  const pad = (value: number): string => String(value).padStart(2, '0');
  const datePart = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`;
  const timePart = `${pad(now.getHours())}${pad(now.getMinutes())}`;
  return `SP-RPT-${datePart}-${timePart}`;
}

function formatReportIssuedAt(now: Date): string {
  const pad = (value: number): string => String(value).padStart(2, '0');
  const datePart = `${now.getFullYear()}/${pad(now.getMonth() + 1)}/${pad(now.getDate())}`;
  const timePart = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  return `${datePart} — ${timePart}`;
}

export function exportDynamicRowsToPdf<T extends object = DynamicRow>(
  columns: ColumnMeta[],
  rows: T[],
  filters: FilterMeta[],
  options: DynamicPdfExportOptions,
): void {
  const visibleColumns = getVisibleColumns(columns);
  if (
    visibleColumns.length === 0 ||
    typeof document === 'undefined' ||
    typeof window === 'undefined'
  ) {
    return;
  }

  const now = new Date();
  const refNumber = buildReportReferenceNumber(now);
  const issuedAt = formatReportIssuedAt(now);
  const safeTitle = escapeHtml(options.title.trim() || 'تقرير بيانات الميناء');
  const safeSubtitle = options.subtitle?.trim()
    ? escapeHtml(options.subtitle.trim())
    : '';
  const documentTitle = (
    options.filename?.trim() ||
    options.title.trim() ||
    refNumber
  )
    .replace(/\.csv$/i, '')
    .replace(/\.pdf$/i, '');
  const safeDocTitle = escapeHtml(documentTitle);

  const totalCount =
    typeof options.totalRecords === 'number' &&
    Number.isFinite(options.totalRecords) &&
    options.totalRecords >= rows.length
      ? options.totalRecords
      : rows.length;
  const recordsSummary =
    totalCount > rows.length
      ? `${rows.length} من أصل ${totalCount}`
      : `${rows.length}`;

  const searchTerm = options.search?.trim() ?? '';
  const activeFilters = (options.activeFilters ?? []).filter(
    (entry) =>
      entry.label.trim().length > 0 && entry.value.trim().length > 0,
  );
  const hasFilterSummary = searchTerm.length > 0 || activeFilters.length > 0;

  const filterChipsHtml = [
    ...(searchTerm
      ? [
          `<span class="rpt-chip"><strong>البحث:</strong> ${escapeHtml(searchTerm)}</span>`,
        ]
      : []),
    ...activeFilters.map(
      (entry) =>
        `<span class="rpt-chip"><strong>${escapeHtml(entry.label)}:</strong> ${escapeHtml(entry.value)}</span>`,
    ),
  ].join('');

  const headerCellsHtml = [
    '<th class="rpt-col-index">م</th>',
    ...visibleColumns.map((column) => `<th>${escapeHtml(column.name)}</th>`),
  ].join('');

  const bodyRowsHtml = rows
    .map((row, rowIndex) => {
      const record = row as Record<string, unknown>;
      const dataCells = visibleColumns
        .map((column) => {
          const formatted = formatCellValueForPdf(
            record[column.secondary_code],
            column,
            filters,
          );
          const escapedText = escapeHtml(formatted.text);
          if (formatted.isLtr) {
            return `<td><span class="rpt-ltr" dir="ltr">${escapedText}</span></td>`;
          }
          return `<td>${escapedText}</td>`;
        })
        .join('');

      return `<tr><td class="rpt-col-index"><span class="rpt-ltr" dir="ltr">${rowIndex + 1}</span></td>${dataCells}</tr>`;
    })
    .join('');

  const html = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8" />
  <title>${safeDocTitle}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800&display=swap" rel="stylesheet" />
  <style>
    @page {
      size: A4 landscape;
      margin: 12mm;
    }

    * {
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
      box-sizing: border-box;
    }

    html, body {
      margin: 0;
      padding: 0;
      background: #ffffff;
      color: #0b2240;
      font-family: 'Cairo', 'Segoe UI', 'Tahoma', sans-serif;
      direction: rtl;
    }

    .rpt-sheet {
      width: 100%;
    }

    .rpt-masthead {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      padding-bottom: 12px;
    }

    .rpt-brand {
      display: flex;
      align-items: center;
      gap: 12px;
      min-width: 240px;
    }

    .rpt-emblem {
      width: 48px;
      height: 48px;
      border-radius: 12px;
      background: linear-gradient(135deg, #0b2240 0%, #2b6cb0 100%);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      border: 1.5px solid #0b2240;
    }

    .rpt-brand-text {
      display: flex;
      flex-direction: column;
      gap: 1px;
    }

    .rpt-brand-authority {
      font-size: 11px;
      font-weight: 700;
      color: #2b6cb0;
      line-height: 1.3;
    }

    .rpt-brand-name {
      font-size: 14px;
      font-weight: 800;
      color: #0b2240;
      line-height: 1.3;
    }

    .rpt-brand-en {
      font-size: 9.5px;
      font-weight: 700;
      letter-spacing: 0.08em;
      color: #64748b;
      direction: ltr;
      text-align: right;
    }

    .rpt-title-block {
      flex: 1;
      text-align: center;
      padding: 0 8px;
    }

    .rpt-title {
      margin: 0;
      font-size: 20px;
      font-weight: 800;
      color: #0b2240;
      line-height: 1.3;
    }

    .rpt-subtitle {
      margin: 4px 0 0;
      font-size: 12px;
      font-weight: 600;
      color: #475569;
      line-height: 1.4;
    }

    .rpt-meta-box {
      min-width: 220px;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      background: #f8fafc;
      padding: 8px 12px;
      font-size: 11px;
      line-height: 1.65;
    }

    .rpt-meta-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }

    .rpt-meta-label {
      color: #475569;
      font-weight: 600;
    }

    .rpt-meta-value {
      color: #0b2240;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
    }

    .rpt-divider {
      border-top: 2px solid #0b2240;
      border-bottom: 1px solid #2b6cb0;
      height: 5px;
      margin-bottom: 12px;
    }

    .rpt-filters-bar {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
      padding: 8px 12px;
      margin-bottom: 12px;
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      font-size: 11.5px;
    }

    .rpt-filters-heading {
      font-weight: 800;
      color: #0b2240;
      margin-inline-end: 4px;
    }

    .rpt-chip {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 2px 9px;
      border-radius: 999px;
      background: #ffffff;
      border: 1px solid #cbd5e1;
      color: #1e293b;
      font-size: 11px;
    }

    .rpt-chip strong {
      color: #0b2240;
    }

    .rpt-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 11.5px;
      table-layout: auto;
    }

    .rpt-table thead {
      display: table-header-group;
    }

    .rpt-table tr {
      break-inside: avoid;
      page-break-inside: avoid;
    }

    .rpt-table thead th {
      background: #0b2240;
      color: #ffffff;
      font-weight: 700;
      text-align: center;
      vertical-align: middle;
      padding: 9px 8px;
      border: 1px solid #0b2240;
      white-space: nowrap;
    }

    .rpt-table tbody td {
      padding: 8px 8px;
      border: 1px solid #cbd5e1;
      text-align: center;
      vertical-align: middle;
      color: #1e293b;
      line-height: 1.45;
      word-break: break-word;
    }

    .rpt-table tbody tr:nth-child(even) {
      background: #f8fafc;
    }

    .rpt-col-index {
      width: 38px;
      font-weight: 700;
      color: #0b2240;
    }

    .rpt-ltr {
      display: inline-block;
      direction: ltr;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }

    .rpt-footer {
      margin-top: 22px;
      break-inside: avoid;
      page-break-inside: avoid;
    }

    .rpt-signatures {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 24px;
      margin-bottom: 16px;
    }

    .rpt-sign-box {
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      padding: 10px 14px 14px;
      text-align: center;
      background: #ffffff;
    }

    .rpt-sign-title {
      font-size: 12px;
      font-weight: 800;
      color: #0b2240;
      margin-bottom: 24px;
    }

    .rpt-sign-line {
      border-bottom: 1.5px dotted #64748b;
      width: 78%;
      margin: 0 auto 6px;
    }

    .rpt-sign-caption {
      font-size: 10.5px;
      color: #64748b;
    }

    .rpt-stamp-note {
      padding-top: 10px;
      border-top: 1px solid #cbd5e1;
      text-align: center;
      font-size: 10.5px;
      font-weight: 600;
      color: #475569;
    }
  </style>
</head>
<body>
  <div class="rpt-sheet">
    <header class="rpt-masthead">
      <div class="rpt-brand">
        <div class="rpt-emblem" aria-hidden="true">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="5" r="2.2" />
            <line x1="12" y1="7.2" x2="12" y2="21" />
            <line x1="8" y1="10.5" x2="16" y2="10.5" />
            <path d="M5 13a7 7 0 0 0 14 0" />
            <polyline points="3.5 14.5 5 13 6.5 14.5" />
            <polyline points="17.5 14.5 19 13 20.5 14.5" />
          </svg>
        </div>
        <div class="rpt-brand-text">
          <span class="rpt-brand-authority">الهيئة العامة لميناء الإسكندرية</span>
          <span class="rpt-brand-name">إدارة ميناء الإسكندرية الدولي</span>
          <span class="rpt-brand-en">ALEXANDRIA INTERNATIONAL PORT</span>
        </div>
      </div>

      <div class="rpt-title-block">
        <h1 class="rpt-title">${safeTitle}</h1>
        ${safeSubtitle ? `<p class="rpt-subtitle">${safeSubtitle}</p>` : ''}
      </div>

      <div class="rpt-meta-box">
        <div class="rpt-meta-row">
          <span class="rpt-meta-label">رقم المرجع:</span>
          <span class="rpt-meta-value" dir="ltr">${escapeHtml(refNumber)}</span>
        </div>
        <div class="rpt-meta-row">
          <span class="rpt-meta-label">تاريخ الإصدار:</span>
          <span class="rpt-meta-value" dir="ltr">${escapeHtml(issuedAt)}</span>
        </div>
        <div class="rpt-meta-row">
          <span class="rpt-meta-label">السجلات المعروضة:</span>
          <span class="rpt-meta-value">${escapeHtml(recordsSummary)}</span>
        </div>
      </div>
    </header>

    <div class="rpt-divider"></div>

    ${
      hasFilterSummary
        ? `<section class="rpt-filters-bar"><span class="rpt-filters-heading">نطاق التقرير والفلاتر المطبقة:</span>${filterChipsHtml}</section>`
        : ''
    }

    <table class="rpt-table">
      <thead>
        <tr>${headerCellsHtml}</tr>
      </thead>
      <tbody>
        ${bodyRowsHtml}
      </tbody>
    </table>

    <footer class="rpt-footer">
      <div class="rpt-signatures">
        <div class="rpt-sign-box">
          <div class="rpt-sign-title">أُعدّ بواسطة</div>
          <div class="rpt-sign-line"></div>
          <div class="rpt-sign-caption">الاسم والتوقيع</div>
        </div>
        <div class="rpt-sign-box">
          <div class="rpt-sign-title">المراجعة والتدقيق</div>
          <div class="rpt-sign-line"></div>
          <div class="rpt-sign-caption">الاسم والتوقيع</div>
        </div>
        <div class="rpt-sign-box">
          <div class="rpt-sign-title">اعتماد إدارة الميناء</div>
          <div class="rpt-sign-line"></div>
          <div class="rpt-sign-caption">التوقيع والختم الرسمي</div>
        </div>
      </div>
      <div class="rpt-stamp-note">
        مستند رسمي صادر من نظام إدارة ميناء الإسكندرية الذكي — Smart Port Management System
      </div>
    </footer>
  </div>
</body>
</html>`;

  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.style.visibility = 'hidden';

  let cleanedUp = false;
  let safetyTimerId: number | null = null;

  const cleanup = () => {
    if (cleanedUp) {
      return;
    }
    cleanedUp = true;
    if (safetyTimerId !== null) {
      window.clearTimeout(safetyTimerId);
      safetyTimerId = null;
    }
    if (iframe.parentNode) {
      iframe.parentNode.removeChild(iframe);
    }
  };

  document.body.appendChild(iframe);

  const iframeWin = iframe.contentWindow;
  const iframeDoc = iframe.contentDocument ?? iframeWin?.document;
  if (!iframeWin || !iframeDoc) {
    cleanup();
    return;
  }

  iframeDoc.open();
  iframeDoc.write(html);
  iframeDoc.close();
  iframeDoc.title = documentTitle;

  const triggerPrint = () => {
    if (cleanedUp) {
      return;
    }

    const handleAfterPrint = () => {
      iframeWin.removeEventListener('afterprint', handleAfterPrint);
      window.setTimeout(cleanup, 150);
    };

    iframeWin.addEventListener('afterprint', handleAfterPrint);
    safetyTimerId = window.setTimeout(cleanup, 60_000);

    try {
      iframeWin.focus();
      iframeWin.print();
    } catch {
      cleanup();
    }
  };

  const fontsReady =
    iframeDoc.fonts && typeof iframeDoc.fonts.ready?.then === 'function'
      ? iframeDoc.fonts.ready.catch(() => undefined)
      : Promise.resolve();

  const fontTimeout = new Promise<void>((resolve) => {
    window.setTimeout(resolve, 650);
  });

  void Promise.race([fontsReady, fontTimeout]).then(() => {
    window.requestAnimationFrame(() => {
      triggerPrint();
    });
  });
}

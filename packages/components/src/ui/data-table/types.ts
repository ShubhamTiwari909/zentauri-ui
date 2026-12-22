import type {
  ComponentPropsWithRef,
  ReactNode,
  Ref,
  TdHTMLAttributes,
  ThHTMLAttributes,
} from "react";

import type { TableProps, TableSortDirection } from "../table";

export type DataTableColumnValue =
  | string
  | number
  | boolean
  | Date
  | null
  | undefined;

export type DataTableColumnTextAlign = NonNullable<TableProps["textAlign"]>;

export type DataTableCellContext<TData> = {
  row: TData;
  value: unknown;
  column: DataTableColumn<TData>;
  rowIndex: number;
};

export type DataTableHeaderContext<TData> = {
  column: DataTableColumn<TData>;
};

export type DataTableColumn<TData, TKey extends string = string> = {
  id: TKey;
  header: ReactNode | ((context: DataTableHeaderContext<TData>) => ReactNode);
  accessor?: keyof TData | ((row: TData) => unknown);
  cell?: (context: DataTableCellContext<TData>) => ReactNode;
  sortable?: boolean;
  sortValue?: (row: TData) => DataTableColumnValue;
  filterable?: boolean;
  filterValue?: (row: TData) => DataTableColumnValue;
  visible?: boolean;
  enableHiding?: boolean;
  textAlign?: DataTableColumnTextAlign;
  className?: string;
  headerClassName?: string;
  cellClassName?: string;
  headerProps?: ThHTMLAttributes<HTMLTableCellElement>;
  cellProps?: TdHTMLAttributes<HTMLTableCellElement>;
};

export type DataTableSearchOptions<TKey extends string = string> = {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  label?: string;
  filterColumnIds?: readonly TKey[];
};

/** The app owns this query and fetches one page per change. */
export type DataTableQuery<TKey extends string = string> = {
  /** One-based page number. */
  page: number;
  pageSize: number;
  search: string;
  sortKey?: TKey;
  sortDirection: TableSortDirection;
};

export type DataTableServerOptions<TKey extends string = string> = {
  query: DataTableQuery<TKey>;
  /** Matching records before pagination. */
  totalRows: number;
  /** Search and sort changes include a reset to page one. */
  onQueryChange: (query: DataTableQuery<TKey>) => void;
};

export type DataTablePaginationOptions = {
  pageSize?: number;
  page?: number;
  defaultPage?: number;
  onPageChange?: (page: number) => void;
  siblingCount?: number;
  boundaryCount?: number;
};

export type DataTableBulkAction<TData> = {
  label: ReactNode;
  onSelect: (selectedRows: TData[]) => void;
  disabled?: boolean;
};

export type DataTableVirtualizationOptions = {
  enabled?: boolean;
  rowHeight: number;
  height: number;
  overscan?: number;
};

export type DataTableProps<TData, TKey extends string = string> = Omit<
  ComponentPropsWithRef<"section">,
  "children" | "onChange"
> &
  Pick<TableProps, "appearance" | "size" | "stickyHeader" | "textAlign"> & {
    /** Supply a single page and control its query. Bypasses client filtering, sorting and slicing. */
    serverSide?: DataTableServerOptions<TKey>;
    data: readonly TData[];
    columns: readonly DataTableColumn<TData, TKey>[];
    /** Required for server-side selection. IDs must be stable across pages. */
    getRowId?: (row: TData, index: number) => string;
    caption?: ReactNode;
    tableClassName?: string;
    tableScrollAreaAriaLabel?: string;
    search?: boolean | DataTableSearchOptions<TKey>;
    sortKey?: TKey;
    defaultSortKey?: TKey;
    sortDirection?: TableSortDirection;
    defaultSortDirection?: TableSortDirection;
    onSortChange?: (sort: {
      sortKey?: TKey;
      sortDirection: TableSortDirection;
    }) => void;
    enableRowSelection?: boolean;
    selectedRowIds?: readonly string[];
    defaultSelectedRowIds?: readonly string[];
    /** IDs span pages. In server mode row objects come from the supplied page only. */
    onRowSelectionChange?: (
      selectedRowIds: string[],
      selectedRows: TData[],
    ) => void;
    enableColumnVisibility?: boolean;
    visibleColumnIds?: readonly TKey[];
    defaultVisibleColumnIds?: readonly TKey[];
    onColumnVisibilityChange?: (visibleColumnIds: TKey[]) => void;
    /** In server mode actions only receive selected rows on this page. */
    bulkActions?: readonly DataTableBulkAction<TData>[];
    pagination?: boolean | DataTablePaginationOptions;
    virtualization?: DataTableVirtualizationOptions;
    showRowCount?: boolean;
    loading?: boolean;
    loadingContent?: ReactNode;
    emptyContent?: ReactNode;
    ref?: Ref<HTMLElement>;
  };

export interface ApiResponse<T> {
  data: T;
  status: number;
  message: string;
  timestamp: Date;
}

export type PaginatedResponse<T> = ApiResponse<T> & {
  page: number;
  totalPages: number;
};

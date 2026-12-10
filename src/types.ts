export type StopCategory = 'Кухня' | 'Бар' | 'Десерты';

export type StopStatus = 'out' | 'low' | 'available';

export type FilterTab = 'all' | 'out' | 'low' | StopCategory;

export interface StopListItem {
  id: string;
  name: string;
  category: StopCategory;
  status: StopStatus;
  portions_left: number | null;
  updated_by: string;
  updated_at: string;
}

export interface ShiftLogEntry {
  id: string;
  dishId: string;
  dishName: string;
  category: StopCategory;
  status: StopStatus;
  portionsLeft: number | null;
  updatedBy: string;
  summary: string;
  timestamp: string;
  read: boolean;
}

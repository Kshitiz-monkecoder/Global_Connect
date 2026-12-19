export interface BookingViewer {
  id: string;
  role: string;
}

export function canViewBooking(
  ownerId: string,
  viewer: BookingViewer | null | undefined
): boolean {
  if (!viewer) return false;
  return viewer.role === "admin" || viewer.id === ownerId;
}

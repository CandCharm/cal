export interface Point {
  x: number;
  y: number;
}

export type ShapeType = 'rectangle' | 'cylinder' | 'custom';
export type HousingType = 'conformal' | 'box';

export interface MoldSettings {
  shapeType: ShapeType;
  housingType: HousingType;
  cavityW: number; // For rectangle/custom width
  cavityL: number; // For rectangle/custom length
  diameter: number; // For cylinder
  cavityH: number;
  rows: number;
  cols: number;
  wallT: number;
  baseT: number;
  density: number;
  pricePerG: number;
  customPolygon: Point[] | null; // Normalized -0.5 to 0.5
}

export interface CalculationResults {
  siliconeVolume: number;
  siliconeWeight: number;
  totalCost: number;
  moldWidth: number;
  moldLength: number;
  moldHeight: number;
}

// SIMULATED shipping-company data. Replace with FastAPI responses; no real pricing or availability.
export const shippingCompanies = [
  { id: 'SC1', name: 'Konkan Maritime Lines', vessel: 'MV Konkan Pride', ratePerTonNm: 1.55, speedKn: 11, risk: 'Low', weather: 'Fair, swell 1.0 m', departureGapDays: 2, rating: 4.4 },
  { id: 'SC2', name: 'Malabar Coastal Carriers', vessel: 'MV Malabar Star', ratePerTonNm: 1.38, speedKn: 9.5, risk: 'Moderate', weather: 'Squalls possible, swell 1.8 m', departureGapDays: 3, rating: 4.1 },
  { id: 'SC3', name: 'Arabian Sea Freight', vessel: 'MV Sagar Meridian', ratePerTonNm: 1.82, speedKn: 12.5, risk: 'Low', weather: 'Fair, swell 0.8 m', departureGapDays: 1, rating: 4.6 },
  { id: 'SC4', name: 'Coromandel Bulk Shipping', vessel: 'MV Coromandel Trader', ratePerTonNm: 1.29, speedKn: 9, risk: 'High', weather: 'Monsoon trough, swell 2.6 m', departureGapDays: 4, rating: 3.8 },
];
export const companyById = (id) => shippingCompanies.find((c) => c.id === id);

import citiesData from './cities.json';

export const CITIES = citiesData.slice(1).map(row => ({
  name: row[0],
  value: row[1],
  lat: parseFloat(row[2]),
  lon: parseFloat(row[3]),
  region: 'درعة تافيلالت',
  id: row[1]
}));

export const DEFAULT_CITY = CITIES[0] || { name: 'الرشيدية', value: 'Errachidia', lat: 31.93, lon: -4.42 };
export const ports = [
  { id: 'NMP', name: 'New Mangalore Port', city: 'Mangaluru', lat: 12.93, lng: 74.81, coast: 'W' },
  { id: 'MRM', name: 'Mormugao Port', city: 'Goa', lat: 15.41, lng: 73.79, coast: 'W' },
  { id: 'JNP', name: 'Jawaharlal Nehru Port', city: 'Navi Mumbai', lat: 18.95, lng: 72.95, coast: 'W' },
  { id: 'KDL', name: 'Deendayal Port', city: 'Kandla', lat: 23.0, lng: 70.22, coast: 'W' },
  { id: 'KOC', name: 'Cochin Port', city: 'Kochi', lat: 9.96, lng: 76.26, coast: 'W' },
  { id: 'TUT', name: 'V.O. Chidambaranar Port', city: 'Tuticorin', lat: 8.76, lng: 78.19, coast: 'E' },
  { id: 'CHE', name: 'Chennai Port', city: 'Chennai', lat: 13.09, lng: 80.3, coast: 'E' },
  { id: 'VIS', name: 'Visakhapatnam Port', city: 'Visakhapatnam', lat: 17.69, lng: 83.29, coast: 'E' },
];
export const portById = (id) => ports.find((p) => p.id === id);
export const portName = (id) => portById(id)?.name ?? id;

export const ASSET_CATEGORIES = [
  { id: 'SVA', label: 'SVA - Small Value Assets' },
  { id: 'SLE', label: 'SLE - Scientific Lab Equipments' },
  { id: 'CP', label: 'CP - Computers & Peripherals' },
  { id: 'EIE', label: 'EIE - Electrical Installation & Equipments' },
  { id: 'PM', label: 'PM - Plant and Machinery' },
  { id: 'ITA', label: 'ITA - Intangible Assets' },
  { id: 'OE', label: 'OE - Office Equipments' },
  { id: 'AVE', label: 'AVE - Audio Visual Equipments' },
  { id: 'FFF', label: 'FFF - Furnitures, Fixtures & Fittings' },
  { id: 'VEHICLES', label: 'VEHICLES' },
];

export const getCategoryLabel = (id) => {
  if (!id) return '—';
  const cat = ASSET_CATEGORIES.find(c => c.id === id);
  return cat ? cat.label : id;
};

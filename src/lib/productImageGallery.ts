import type { BusinessType } from '../types';

import sourdoughImg from '../assets/images/demo_sourdough_bread_1798300395551.jpg';
import milkImg from '../assets/images/demo_milk_carton_1798300397574.jpg';
import oilImg from '../assets/images/demo_sunflower_oil_1798300398213.jpg';
import riceImg from '../assets/images/demo_rice_bag_1798300398539.jpg';
import coffeeImg from '../assets/images/demo_coffee_bag_1798300398126.jpg';
import cheeseImg from '../assets/images/demo_sliced_cheese_1798300400550.jpg';
import waterImg from '../assets/images/demo_mineral_water_1798300398025.jpg';
import detergentImg from '../assets/images/demo_laundry_detergent_1798300398162.jpg';
import eggsImg from '../assets/images/demo_eggs_carton_1798302208499.jpg';
import pastaImg from '../assets/images/demo_pasta_pack_1798302210121.jpg';
import sugarImg from '../assets/images/demo_sugar_bag_1798302210800.jpg';
import sodaImg from '../assets/images/demo_soda_bottle_1798302209845.jpg';
import yogurtImg from '../assets/images/demo_yogurt_cup_1798302211195.jpg';
import applesImg from '../assets/images/demo_fresh_apples_1798302211183.jpg';

import paracetamolImg from '../assets/images/demo_pharma_paracetamol_1798300424379.jpg';
import ibuprofenImg from '../assets/images/demo_pharma_ibuprofen_1798300424589.jpg';
import amoxicillinImg from '../assets/images/demo_pharma_amoxicillin_1798300424770.jpg';
import clonazepamImg from '../assets/images/demo_pharma_clonazepam_1798300424487.jpg';
import losartanImg from '../assets/images/demo_pharma_losartan_1798300424110.jpg';
import vitamincImg from '../assets/images/demo_pharma_vitaminc_1798300423241.jpg';
import metforminImg from '../assets/images/demo_pharma_metformin_1798300424634.jpg';
import zolpidemImg from '../assets/images/demo_pharma_zolpidem_1798300425474.jpg';

// Restaurante — Comida Chilena (18)
import clCompletoCompletoImg from '../assets/images/cl_completo_completo_1798464579880.jpg';
import clCompletoItalianoImg from '../assets/images/cl_completo_italiano_1798464580945.jpg';
import clAsLucoImg from '../assets/images/cl_as_luco_1798464579995.jpg';
import clAsItalianoImg from '../assets/images/cl_as_italiano_1798464578057.jpg';
import clAsChacareroImg from '../assets/images/cl_as_chacarero_1798464580379.jpg';
import clSandChurrascoItalianoImg from '../assets/images/cl_sand_churrasco_italiano_1798464600486.jpg';
import clSandChurrascoChacareroImg from '../assets/images/cl_sand_churrasco_chacarero_1798464600993.jpg';
import clSandBarrosLucoImg from '../assets/images/cl_sand_barros_luco_1798464602308.jpg';
import clSandHamburguesaItalianaImg from '../assets/images/cl_sand_hamburguesa_italiana_1798464603367.jpg';
import clSandHamburguesaChacareraImg from '../assets/images/cl_sand_hamburguesa_chacarera_1798464600173.jpg';
import clSandHuevoRevueltoImg from '../assets/images/cl_sand_huevo_revuelto_1798464623267.jpg';
import clSandHuevoJamonImg from '../assets/images/cl_sand_huevo_jamon_1798464626773.jpg';
import clSandHuevoQuesoImg from '../assets/images/cl_sand_huevo_queso_1798464626250.jpg';
import clSandHuevoJamonQuesoImg from '../assets/images/cl_sand_huevo_jamon_queso_1798464622953.jpg';
import clSandAliadoImg from '../assets/images/cl_sand_aliado_1798464627570.jpg';
import clPlatoLomitoCerdoImg from '../assets/images/cl_plato_lomito_cerdo_1798464651769.jpg';
import clPlatoHamburguesaCaseraImg from '../assets/images/cl_plato_hamburguesa_casera_1798464653028.jpg';
import clPlatoTortillaVerdurasImg from '../assets/images/cl_plato_tortilla_verduras_1798464651692.jpg';

export type PresetGalleryCategory = 'restaurant' | 'store' | 'pharmacy';

export interface PresetProductImage {
  id: string;
  label: string;
  category: PresetGalleryCategory;
  url: string;
}

export const PRESET_PRODUCT_IMAGES: PresetProductImage[] = [
  // Restaurante / Comida Chilena (18)
  { id: 'cl-completo-completo', label: 'Completo completo', category: 'restaurant', url: clCompletoCompletoImg },
  { id: 'cl-completo-italiano', label: 'Completo italiano', category: 'restaurant', url: clCompletoItalianoImg },
  { id: 'cl-as-luco', label: 'As luco', category: 'restaurant', url: clAsLucoImg },
  { id: 'cl-as-italiano', label: 'As italiano', category: 'restaurant', url: clAsItalianoImg },
  { id: 'cl-as-chacarero', label: 'As chacarero', category: 'restaurant', url: clAsChacareroImg },
  { id: 'cl-sand-churrasco-italiano', label: 'Sand. Churrasco italiano', category: 'restaurant', url: clSandChurrascoItalianoImg },
  { id: 'cl-sand-churrasco-chacarero', label: 'Sand. Churrasco chacarero', category: 'restaurant', url: clSandChurrascoChacareroImg },
  { id: 'cl-sand-barros-luco', label: 'Sand. Barros Luco', category: 'restaurant', url: clSandBarrosLucoImg },
  { id: 'cl-sand-hamburguesa-italiana', label: 'Sand. Hamburguesa italiana', category: 'restaurant', url: clSandHamburguesaItalianaImg },
  { id: 'cl-sand-hamburguesa-chacarera', label: 'Sand. Hamburguesa chacarera', category: 'restaurant', url: clSandHamburguesaChacareraImg },
  { id: 'cl-sand-huevo-revuelto', label: 'Sand. Huevo revuelto', category: 'restaurant', url: clSandHuevoRevueltoImg },
  { id: 'cl-sand-huevo-jamon', label: 'Sand. Huevo con jamón', category: 'restaurant', url: clSandHuevoJamonImg },
  { id: 'cl-sand-huevo-queso', label: 'Sand. Huevo con queso', category: 'restaurant', url: clSandHuevoQuesoImg },
  { id: 'cl-sand-huevo-jamon-queso', label: 'Sand. Huevo jamón y queso', category: 'restaurant', url: clSandHuevoJamonQuesoImg },
  { id: 'cl-sand-aliado', label: 'Sand. Aliado', category: 'restaurant', url: clSandAliadoImg },
  { id: 'cl-plato-lomito-cerdo', label: 'Lomito de cerdo (arroz, papas y ensalada)', category: 'restaurant', url: clPlatoLomitoCerdoImg },
  { id: 'cl-plato-hamburguesa-casera', label: 'Hamburguesa casera (arroz, papas y ensalada)', category: 'restaurant', url: clPlatoHamburguesaCaseraImg },
  { id: 'cl-plato-tortilla-verduras', label: 'Tortilla de verduras (arroz, papas y ensalada)', category: 'restaurant', url: clPlatoTortillaVerdurasImg },

  // Tienda / Abarrotes (14)
  { id: 'st-bread', label: 'Pan artesanal', category: 'store', url: sourdoughImg },
  { id: 'st-milk', label: 'Leche', category: 'store', url: milkImg },
  { id: 'st-eggs', label: 'Huevos', category: 'store', url: eggsImg },
  { id: 'st-cheese', label: 'Queso laminado', category: 'store', url: cheeseImg },
  { id: 'st-yogurt', label: 'Yogur', category: 'store', url: yogurtImg },
  { id: 'st-apples', label: 'Frutas / Manzanas', category: 'store', url: applesImg },
  { id: 'st-oil', label: 'Aceite', category: 'store', url: oilImg },
  { id: 'st-rice', label: 'Arroz', category: 'store', url: riceImg },
  { id: 'st-pasta', label: 'Pasta / Fideos', category: 'store', url: pastaImg },
  { id: 'st-sugar', label: 'Azúcar / Harina', category: 'store', url: sugarImg },
  { id: 'st-coffee', label: 'Café', category: 'store', url: coffeeImg },
  { id: 'st-water', label: 'Agua mineral', category: 'store', url: waterImg },
  { id: 'st-soda', label: 'Bebida / Refresco', category: 'store', url: sodaImg },
  { id: 'st-detergent', label: 'Detergente / Aseo', category: 'store', url: detergentImg },

  // Farmacia (8)
  { id: 'ph-paracetamol', label: 'Analgésico / Caja', category: 'pharmacy', url: paracetamolImg },
  { id: 'ph-ibuprofen', label: 'Antiinflamatorio', category: 'pharmacy', url: ibuprofenImg },
  { id: 'ph-amoxicillin', label: 'Antibiótico', category: 'pharmacy', url: amoxicillinImg },
  { id: 'ph-clonazepam', label: 'Controlado', category: 'pharmacy', url: clonazepamImg },
  { id: 'ph-losartan', label: 'Hipertensión', category: 'pharmacy', url: losartanImg },
  { id: 'ph-vitaminc', label: 'Vitamina C / Tubo', category: 'pharmacy', url: vitamincImg },
  { id: 'ph-metformin', label: 'Comprimidos', category: 'pharmacy', url: metforminImg },
  { id: 'ph-zolpidem', label: 'Receta retenida', category: 'pharmacy', url: zolpidemImg },
];

export function getDefaultGalleryFilterForBusiness(type?: BusinessType | string): PresetGalleryCategory | 'all' {
  if (type === 'restaurant') return 'restaurant';
  if (type === 'pharmacy') return 'pharmacy';
  if (type === 'generic') return 'store';
  return 'all';
}

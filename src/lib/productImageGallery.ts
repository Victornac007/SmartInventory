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

export type PresetGalleryCategory = 'store' | 'pharmacy';

export interface PresetProductImage {
  id: string;
  label: string;
  category: PresetGalleryCategory;
  url: string;
}

export const PRESET_PRODUCT_IMAGES: PresetProductImage[] = [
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
  if (type === 'pharmacy') return 'pharmacy';
  if (type === 'generic') return 'store';
  return 'all';
}

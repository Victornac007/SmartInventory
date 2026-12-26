import type { BusinessType, Category, Product } from '../types';

import sourdoughImg from '../assets/images/demo_sourdough_bread_1798300395551.jpg';
import milkImg from '../assets/images/demo_milk_carton_1798300397574.jpg';
import oilImg from '../assets/images/demo_sunflower_oil_1798300398213.jpg';
import riceImg from '../assets/images/demo_rice_bag_1798300398539.jpg';
import coffeeImg from '../assets/images/demo_coffee_bag_1798300398126.jpg';
import cheeseImg from '../assets/images/demo_sliced_cheese_1798300400550.jpg';
import waterImg from '../assets/images/demo_mineral_water_1798300398025.jpg';
import detergentImg from '../assets/images/demo_laundry_detergent_1798300398162.jpg';

import paracetamolImg from '../assets/images/demo_pharma_paracetamol_1798300424379.jpg';
import ibuprofenImg from '../assets/images/demo_pharma_ibuprofen_1798300424589.jpg';
import amoxicillinImg from '../assets/images/demo_pharma_amoxicillin_1798300424770.jpg';
import clonazepamImg from '../assets/images/demo_pharma_clonazepam_1798300424487.jpg';
import losartanImg from '../assets/images/demo_pharma_losartan_1798300424110.jpg';
import vitamincImg from '../assets/images/demo_pharma_vitaminc_1798300423241.jpg';
import metforminImg from '../assets/images/demo_pharma_metformin_1798300424634.jpg';
import zolpidemImg from '../assets/images/demo_pharma_zolpidem_1798300425474.jpg';

export interface StarterCatalog {
  label: string;
  categories: Category[];
  products: Product[];
}

export function getStarterCatalogForType(type: BusinessType | string): StarterCatalog | null {
  if (type === 'generic') {
    return {
      label: '8 productos generales de tienda con foto',
      categories: [
        { id: 'cat_panaderia', name: 'Panadería', sortOrder: 1 },
        { id: 'cat_lacteos', name: 'Lácteos', sortOrder: 2 },
        { id: 'cat_abarrotes', name: 'Abarrotes', sortOrder: 3 },
        { id: 'cat_desayuno', name: 'Desayuno', sortOrder: 4 },
        { id: 'cat_bebidas', name: 'Bebidas', sortOrder: 5 },
        { id: 'cat_aseo', name: 'Aseo', sortOrder: 6 },
      ],
      products: [
        {
          id: 'p_init_s1',
          name: 'Pan Masa Madre Artesanal',
          categoryId: 'cat_panaderia',
          type: 'Perecedero',
          unit: 'kg',
          minStock: 5,
          currentStock: 14.5,
          supplierId: '',
          barcode: '2000101',
          cost: 1950,
          price: 3700,
          saleByWeight: true,
          imageUrl: sourdoughImg,
        },
        {
          id: 'p_init_s2',
          name: 'Leche Entera 1L',
          categoryId: 'cat_lacteos',
          type: 'Perecedero',
          unit: 'un',
          minStock: 12,
          currentStock: 34,
          supplierId: '',
          barcode: '780290000112',
          cost: 890,
          price: 1290,
          imageUrl: milkImg,
        },
        {
          id: 'p_init_s3',
          name: 'Aceite Maravilla 1L',
          categoryId: 'cat_abarrotes',
          type: 'No perecedero',
          unit: 'un',
          minStock: 12,
          currentStock: 18,
          supplierId: '',
          barcode: '780161000421',
          cost: 1850,
          price: 2590,
          imageUrl: oilImg,
        },
        {
          id: 'p_init_s4',
          name: 'Arroz Grado 1 (1 kg)',
          categoryId: 'cat_abarrotes',
          type: 'No perecedero',
          unit: 'un',
          minStock: 10,
          currentStock: 28,
          supplierId: '',
          barcode: '780123400881',
          cost: 1080,
          price: 1650,
          imageUrl: riceImg,
        },
        {
          id: 'p_init_s5',
          name: 'Café Grano Molido 500 g',
          categoryId: 'cat_desayuno',
          type: 'No perecedero',
          unit: 'un',
          minStock: 8,
          currentStock: 12,
          supplierId: '',
          barcode: '780998811223',
          cost: 4300,
          price: 6490,
          imageUrl: coffeeImg,
        },
        {
          id: 'p_init_s6',
          name: 'Queso Gauda Laminado',
          categoryId: 'cat_lacteos',
          type: 'Perecedero',
          unit: 'kg',
          minStock: 4,
          currentStock: 6.5,
          supplierId: '',
          barcode: '2000205',
          cost: 6800,
          price: 10900,
          saleByWeight: true,
          imageUrl: cheeseImg,
        },
        {
          id: 'p_init_s7',
          name: 'Agua Mineral sin Gas 1,5L',
          categoryId: 'cat_bebidas',
          type: 'No perecedero',
          unit: 'un',
          minStock: 18,
          currentStock: 42,
          supplierId: '',
          barcode: '780162000511',
          cost: 520,
          price: 990,
          imageUrl: waterImg,
        },
        {
          id: 'p_init_s8',
          name: 'Detergente Líquido 3L',
          categoryId: 'cat_aseo',
          type: 'No perecedero',
          unit: 'un',
          minStock: 6,
          currentStock: 15,
          supplierId: '',
          barcode: '780554433221',
          cost: 4950,
          price: 7490,
          imageUrl: detergentImg,
        },
      ],
    };
  }

  if (type === 'pharmacy') {
    return {
      label: '8 productos generales de farmacia con foto',
      categories: [
        { id: 'cat_venta_libre', name: 'Venta libre', sortOrder: 1 },
        { id: 'cat_receta_simple', name: 'Receta simple', sortOrder: 2 },
        { id: 'cat_controlados', name: 'Controlados', sortOrder: 3 },
      ],
      products: [
        {
          id: 'p_init_f1',
          name: 'Paracetamol 500 mg (x20)',
          categoryId: 'cat_venta_libre',
          type: 'No perecedero',
          unit: 'un',
          minStock: 30,
          currentStock: 120,
          supplierId: '',
          barcode: '841234567891',
          cost: 1150,
          price: 2490,
          activeIngredient: 'Paracetamol',
          laboratory: 'Lab. Chile',
          requiresPrescription: false,
          imageUrl: paracetamolImg,
        },
        {
          id: 'p_init_f2',
          name: 'Ibuprofeno 400 mg (x20)',
          categoryId: 'cat_venta_libre',
          type: 'No perecedero',
          unit: 'un',
          minStock: 25,
          currentStock: 88,
          supplierId: '',
          barcode: '841333222111',
          cost: 1100,
          price: 2190,
          activeIngredient: 'Ibuprofeno',
          laboratory: 'Saval',
          requiresPrescription: false,
          imageUrl: ibuprofenImg,
        },
        {
          id: 'p_init_f3',
          name: 'Amoxicilina 500 mg (x16)',
          categoryId: 'cat_receta_simple',
          type: 'No perecedero',
          unit: 'un',
          minStock: 15,
          currentStock: 24,
          supplierId: '',
          barcode: '841555333111',
          cost: 3400,
          price: 7200,
          activeIngredient: 'Amoxicilina',
          laboratory: 'Bagó',
          requiresPrescription: true,
          imageUrl: amoxicillinImg,
        },
        {
          id: 'p_init_f4',
          name: 'Clonazepam 2 mg (x30)',
          categoryId: 'cat_controlados',
          type: 'No perecedero',
          unit: 'un',
          minStock: 15,
          currentStock: 18,
          supplierId: '',
          barcode: '841987654321',
          cost: 4500,
          price: 9900,
          activeIngredient: 'Clonazepam',
          laboratory: 'Lab. Chile',
          requiresPrescription: true,
          imageUrl: clonazepamImg,
        },
        {
          id: 'p_init_f5',
          name: 'Losartán 50 mg (x30)',
          categoryId: 'cat_receta_simple',
          type: 'No perecedero',
          unit: 'un',
          minStock: 20,
          currentStock: 32,
          supplierId: '',
          barcode: '841444555666',
          cost: 2100,
          price: 4990,
          activeIngredient: 'Losartán Potásico',
          laboratory: 'Andrómaco',
          requiresPrescription: true,
          imageUrl: losartanImg,
        },
        {
          id: 'p_init_f6',
          name: 'Vitamina C Efervescente',
          categoryId: 'cat_venta_libre',
          type: 'No perecedero',
          unit: 'un',
          minStock: 12,
          currentStock: 44,
          supplierId: '',
          barcode: '841777888999',
          cost: 2800,
          price: 4890,
          activeIngredient: 'Ácido Ascórbico',
          laboratory: 'Bayer',
          requiresPrescription: false,
          imageUrl: vitamincImg,
        },
        {
          id: 'p_init_f7',
          name: 'Metformina 850 mg (x30)',
          categoryId: 'cat_receta_simple',
          type: 'No perecedero',
          unit: 'un',
          minStock: 16,
          currentStock: 28,
          supplierId: '',
          barcode: '841111222333',
          cost: 2300,
          price: 5400,
          activeIngredient: 'Metformina',
          laboratory: 'Saval',
          requiresPrescription: true,
          imageUrl: metforminImg,
        },
        {
          id: 'p_init_f8',
          name: 'Zolpidem 10 mg (x30)',
          categoryId: 'cat_controlados',
          type: 'No perecedero',
          unit: 'un',
          minStock: 10,
          currentStock: 14,
          supplierId: '',
          barcode: '841666777000',
          cost: 5900,
          price: 12490,
          activeIngredient: 'Zolpidem',
          laboratory: 'Synthon',
          requiresPrescription: true,
          imageUrl: zolpidemImg,
        },
      ],
    };
  }

  return null;
}

export function hasStarterCatalogForType(type: BusinessType | string): boolean {
  return type === 'generic' || type === 'pharmacy';
}

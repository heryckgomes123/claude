/**
 * Coleções da vitrine (menu de departamentos, atalhos da home, filtros do catálogo).
 * São calculadas a partir do nome/categoria do produto — não exigem mudança no banco:
 * um boton novo cadastrado como "BT Tesoureiro…" já aparece em "Botons" e em "Cargos".
 */
import { normalize } from '../lib/format'
import { universeOf, type Product } from './catalog'

export type CollectionId = 'botons' | 'cargos' | 'paramentos' | 'presentes' | 'demolay' | 'arco-iris' | 'filhas-de-jo' | 'impressao-3d'

export type Collection = {
  id: CollectionId
  name: string
  blurb: string
  /** produto preferido para a capa (precisa ter foto) */
  cover?: string
  test: (p: Product) => boolean
}

const has = (p: Product, re: RegExp) => re.test(normalize(p.name))
const isBoton = (p: Product) => p.category === 'joias-acessorios' && has(p, /^(bt|boton)\b/)
const CARGO = /(diacono|experto|vigilante|tesoureiro|banquete|cerimonia|hospitaleiro|cobridor|bibliotecario|arquiteto|guarda do templo|porta (espada|bandeira|estandarte)|harmonia|instalado|veneravel|deputado)/
const DEMOLAY = /(demolay|cavaleiro|escudeiro)/
const ARCO_IRIS = /(arco-?iris|rainbow|advisor|iorg|smurfette)/

export const COLLECTIONS: Collection[] = [
  { id: 'botons', name: 'Botons', blurb: 'Botons de lapela para Maçons, DeMolay, Arco-Íris e Filhas de Jó.', cover: 'boton-esquadro-e-compasso-redondo-azul-bt005a', test: isBoton },
  { id: 'cargos', name: 'Botons de cargo', blurb: 'Diácono, Experto, Tesoureiro, Mestre de Cerimônias e todos os cargos da Loja.', cover: 'bt-1-e-2-diacono-gob-2-diacono-gl-dourado', test: (p) => isBoton(p) && has(p, CARGO) },
  { id: 'paramentos', name: 'Paramentos', blurb: 'Conjuntos, punhos, cintos e aventais.', cover: 'conjunto-comab-segundo-vigilante', test: (p) => p.category === 'paramentos' || p.category === 'aventais' },
  { id: 'presentes', name: 'Presentes', blurb: 'Estatuetas, malhetes e lembranças para presentear um Irmão.', cover: 'estatueta-colunas-douradas', test: (p) => p.category === 'presentes-maconicos' },
  { id: 'demolay', name: 'DeMolay', blurb: 'Botons da Ordem DeMolay, Cavaleiros e Escudeiros.', cover: 'bt-demolay-grande', test: (p) => has(p, DEMOLAY) },
  { id: 'arco-iris', name: 'Arco-Íris', blurb: 'Botons da Ordem Internacional do Arco-Íris para Meninas.', cover: 'bt-arco-iris-coracao', test: (p) => has(p, ARCO_IRIS) },
  { id: 'filhas-de-jo', name: 'Filhas de Jó', blurb: 'Botons e pingentes das Filhas de Jó.', cover: 'bt-filhas-de-jo-morena', test: (p) => has(p, /filhas de jo/) },
  { id: 'impressao-3d', name: 'Impressão 3D', blurb: 'Decoração, utilidades e peças sob medida.', test: (p) => universeOf(p) === '3d' },
]

export const collectionById = (id: string) => COLLECTIONS.find((c) => c.id === id)
export const inCollection = (id: CollectionId, products: Product[]) => {
  const c = collectionById(id)
  return c ? products.filter((p) => !p.href && c.test(p)) : []
}

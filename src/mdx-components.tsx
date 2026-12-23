import type { MDXComponents } from "mdx/types";
import { Terminal } from "@/components/mdx/Terminal";
import {
  Atama,
  Eslatma,
  HayotiyMisol,
  Klavish,
  Savol,
  Tarif,
  YonLavha,
} from "@/components/mdx/Callouts";
import { Mermaid } from "@/components/mdx/Mermaid";
import { Rasm } from "@/components/mdx/Figure";
import { VaqtChizigi } from "@/components/mdx/Timeline";
import { Qatlamlar } from "@/components/mdx/Layers";
import { QatorTahlili } from "@/components/mdx/LineAnatomy";

/**
 * Barcha .mdx fayllarda import qilmasdan ishlatiladigan komponentlar.
 * Bobga xos animatsiyalar esa src/components/animations/ dan MDX ichida import qilinadi.
 */
const components: MDXComponents = {
  Terminal,
  Tarif,
  HayotiyMisol,
  Eslatma,
  YonLavha,
  Atama,
  Klavish,
  Savol,
  Mermaid,
  Rasm,
  VaqtChizigi,
  Qatlamlar,
  QatorTahlili,
};

export function useMDXComponents(): MDXComponents {
  return components;
}

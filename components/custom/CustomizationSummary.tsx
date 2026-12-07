import type { CustomColorChoice, CustomKind } from "@/lib/api";

interface Props {
  customText?: string;
  customKind?: CustomKind;
  customColors?: CustomColorChoice[];
  className?: string;
}

/**
 * Lo que el cliente personalizó, para el carrito y el resumen del checkout.
 * La frase del tote se muestra con su punto final (el punto negro del diseño);
 * el nombre del plato, tal cual.
 */
export default function CustomizationSummary({ customText, customKind, customColors, className = "" }: Props) {
  if (!customText && !customColors?.length) return null;
  return (
    <div className={`flex flex-col gap-1 text-xs text-gray-500 ${className}`}>
      {customText &&
        (customKind === "PET_BOWL" ? (
          <span>Nombre: {customText}</span>
        ) : (
          <span className="whitespace-pre-line">Frase: “{customText}.”</span>
        ))}
      {!!customColors?.length && (
        <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          {customColors.map((c) => (
            <span key={c.part} className="inline-flex items-center gap-1">
              <span className="inline-block h-3 w-3 rounded-full border border-black/15" style={{ background: c.hex }} />
              {c.part}: {c.name}
            </span>
          ))}
        </span>
      )}
    </div>
  );
}

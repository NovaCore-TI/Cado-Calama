import "server-only";
import PDFDocument from "pdfkit";
import fs from "node:fs";
import path from "node:path";
import { CLINIC } from "./clinic";

const assetCache = new Map<string, Buffer>();
function loadAsset(...segments: string[]): Buffer {
  const key = segments.join("/");
  let buf = assetCache.get(key);
  if (!buf) {
    buf = fs.readFileSync(path.join(process.cwd(), "public", ...segments));
    assetCache.set(key, buf);
  }
  return buf;
}

export interface GuideSection { heading: string; points: string[] }
export interface GuideDocument {
  id: string; slug: string; titulo: string; categoria: string; descripcion: string;
  contenido: GuideSection[]; activo: boolean; revisado_en: string | null;
}

const BRAND = {
  plum: "#513D49",
  magenta: "#A14B92",
  magentaDeep: "#8A3D7D",
  lavender: "#F8EFF6",
  lavenderBorder: "#E5D3E2",
  surface: "#F6F8F8",
  border: "#E2E7E7",
  ink: "#3B3138",
  muted: "#665D66",
  amberBg: "#FEF3C7",
  amberBorder: "#F59E0B",
  amberInk: "#92400E",
} as const;

const PAGE = {
  width: 595.28,
  height: 841.89,
  marginX: 44,
  topStart: 42,
  contentWidth: 595.28 - 88,
  bottomLimit: 768,
} as const;

function formatRevisionDate(iso: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const parts = new Intl.DateTimeFormat("es-CL", {
    timeZone: "America/Santiago",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value;
  const day = get("day");
  const month = get("month");
  const year = get("year");
  return day && month && year ? `${day}/${month}/${year}` : null;
}

export async function generateGuidePdf(guide: GuideDocument): Promise<{ bytes: Buffer; pages: number }> {
  const regularFont = loadAsset("fonts", "Poppins-Regular.ttf");
  const boldFont = loadAsset("fonts", "Poppins-SemiBold.ttf");
  const logoImage = loadAsset("brand", "image2.png");

  const doc = new PDFDocument({
    size: "A4",
    margins: { top: PAGE.topStart, bottom: 58, left: PAGE.marginX, right: PAGE.marginX },
    bufferPages: true,
    font: regularFont as unknown as string,
    tagged: true,
    lang: "es-CL",
    displayTitle: true,
    info: {
      Title: guide.titulo,
      Author: "CADO Odontología",
      Subject: guide.categoria,
      Keywords: `CADO, Odontología, Calama, ${guide.categoria}`,
      CreationDate: new Date(guide.revisado_en || "2026-10-24T00:00:00Z"),
      ModDate: new Date(guide.revisado_en || "2026-10-24T00:00:00Z"),
    },
  });

  doc.registerFont("Body", regularFont);
  doc.registerFont("Heading", boldFont);

  const chunks: Buffer[] = [];
  const finished = new Promise<Buffer>((resolve, reject) => {
    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });

  const root = doc.struct("Document");
  doc.addStructure(root);

  const drawArtifact = (draw: () => void) => {
    doc.markContent("Artifact");
    doc.save();
    draw();
    doc.restore();
    doc.endMarkedContent();
  };

  const addPageWithReset = () => {
    doc.addPage();
    doc.y = PAGE.topStart;
  };

  const ensureSpace = (neededHeight: number) => {
    if (doc.y > PAGE.topStart + 8 && doc.y + neededHeight > PAGE.bottomLimit) {
      addPageWithReset();
    }
  };

  const addTaggedText = (
    tag: "H1" | "H2" | "P",
    value: string,
    opts: {
      x?: number;
      y?: number;
      width?: number;
      size: number;
      bold?: boolean;
      color?: string;
      lineGap?: number;
      align?: "left" | "right" | "center" | "justify";
      characterSpacing?: number;
    },
  ) => {
    const x = opts.x ?? PAGE.marginX;
    const width = opts.width ?? PAGE.contentWidth;
    doc
      .font(opts.bold ? "Heading" : "Body")
      .fontSize(opts.size)
      .fillColor(opts.color ?? BRAND.ink);
    const marked = doc.markStructureContent(tag);
    doc.text(value, x, opts.y ?? doc.y, {
      width,
      lineGap: opts.lineGap ?? 3,
      align: opts.align ?? "left",
      characterSpacing: opts.characterSpacing ?? 0,
    });
    doc.endMarkedContent();
    root.add(doc.struct(tag, {}, [marked]));
  };

  // --- 1. ENCABEZADO EDITORIAL CADO ---
  const headerTop = 26;
  drawArtifact(() => {
    doc.image(logoImage, PAGE.marginX, headerTop, { height: 34 });
    doc
      .moveTo(PAGE.marginX, headerTop + 44)
      .lineTo(PAGE.width - PAGE.marginX, headerTop + 44)
      .lineWidth(1)
      .strokeColor(BRAND.border)
      .stroke();
  });

  addTaggedText("P", "CADO ODONTOLOGÍA · CALAMA", {
    x: PAGE.marginX + 190,
    y: headerTop + 3,
    width: PAGE.contentWidth - 190,
    size: 8.5,
    bold: true,
    color: BRAND.magenta,
    align: "right",
    characterSpacing: 0.7,
    lineGap: 1,
  });
  drawArtifact(() => {
    doc
      .font("Body")
      .fontSize(8)
      .fillColor(BRAND.muted)
      .text("Guía clínica educativa para pacientes", PAGE.marginX + 190, headerTop + 17, {
        width: PAGE.contentWidth - 190,
        align: "right",
      });
  });

  doc.y = headerTop + 56;

  // --- 2. PÍLDORA DE CATEGORÍA + FECHA DE REVISIÓN ---
  const categoryLabel = guide.categoria.toUpperCase();
  doc.font("Heading").fontSize(7.5);
  const pillTextWidth = doc.widthOfString(categoryLabel, { characterSpacing: 0.6 });
  const pillWidth = Math.min(PAGE.contentWidth - 140, pillTextWidth + 20);
  const pillY = doc.y;
  drawArtifact(() => {
    doc
      .roundedRect(PAGE.marginX, pillY, pillWidth, 18, 9)
      .fillAndStroke(BRAND.lavender, BRAND.lavenderBorder);
  });
  addTaggedText("P", categoryLabel, {
    x: PAGE.marginX + 10,
    y: pillY + 4,
    width: pillWidth - 16,
    size: 7.5,
    bold: true,
    color: BRAND.magentaDeep,
    characterSpacing: 0.6,
    lineGap: 0,
  });

  const revisionDate = formatRevisionDate(guide.revisado_en);
  if (revisionDate) {
    drawArtifact(() => {
      doc
        .font("Body")
        .fontSize(7.5)
        .fillColor(BRAND.muted)
        .text(`Revisión clínica · ${revisionDate}`, PAGE.marginX + pillWidth + 12, pillY + 4, {
          width: PAGE.contentWidth - pillWidth - 12,
          align: "right",
        });
    });
  }

  doc.y = pillY + 26;

  // --- 3. TÍTULO PRINCIPAL (H1) ---
  addTaggedText("H1", guide.titulo, {
    size: 18,
    bold: true,
    color: BRAND.plum,
    lineGap: 2,
  });
  doc.y += 8;

  // --- 4. RESUMEN / CALLOUT DE BIENVENIDA ---
  doc.font("Body").fontSize(9.5);
  const descWidth = PAGE.contentWidth - 28;
  const descHeight = doc.heightOfString(guide.descripcion, { width: descWidth, lineGap: 3 });
  const descBoxHeight = descHeight + 14;
  const descBoxY = doc.y;
  drawArtifact(() => {
    doc
      .roundedRect(PAGE.marginX, descBoxY, PAGE.contentWidth, descBoxHeight, 8)
      .fill(BRAND.lavender);
    doc
      .roundedRect(PAGE.marginX, descBoxY, 4, descBoxHeight, 2)
      .fill(BRAND.magenta);
  });
  addTaggedText("P", guide.descripcion, {
    x: PAGE.marginX + 16,
    y: descBoxY + 8,
    width: descWidth,
    size: 9.5,
    color: BRAND.ink,
    lineGap: 3,
  });
  doc.y = descBoxY + descBoxHeight + 12;

  // --- 5. AVISO DE BORRADOR SI NO ESTÁ PUBLICADA ---
  if (!guide.revisado_en) {
    const draftMsg = "Borrador para revisión profesional. No publicado para pacientes.";
    doc.font("Heading").fontSize(8.5);
    const draftH = doc.heightOfString(draftMsg, { width: PAGE.contentWidth - 24 }) + 12;
    const draftY = doc.y;
    drawArtifact(() => {
      doc
        .roundedRect(PAGE.marginX, draftY, PAGE.contentWidth, draftH, 6)
        .fillAndStroke(BRAND.amberBg, BRAND.amberBorder);
    });
    addTaggedText("P", draftMsg, {
      x: PAGE.marginX + 12,
      y: draftY + 6.5,
      width: PAGE.contentWidth - 24,
      size: 8.5,
      bold: true,
      color: BRAND.amberInk,
      lineGap: 1,
    });
    doc.y = draftY + draftH + 10;
  }

  // --- 6. SECCIONES CLÍNICAS CON DISEÑO CADO ---
  const bulletIndent = 16;
  const pointWidth = PAGE.contentWidth - bulletIndent - 8;

  for (const section of guide.contenido) {
    doc.font("Heading").fontSize(10.5);
    const headingTextH = doc.heightOfString(section.heading, { width: PAGE.contentWidth - 22, lineGap: 2 });
    const headingBoxH = headingTextH + 10;

    doc.font("Body").fontSize(9.5);
    const firstPointH = section.points[0]
      ? doc.heightOfString(section.points[0], { width: pointWidth, lineGap: 2.5 }) + 6
      : 0;

    // Mantener el título de sección unido al menos a su primera indicación.
    ensureSpace(headingBoxH + firstPointH + 12);

    const headingY = doc.y;
    drawArtifact(() => {
      doc
        .roundedRect(PAGE.marginX, headingY, PAGE.contentWidth, headingBoxH, 6)
        .fill(BRAND.surface);
      doc
        .roundedRect(PAGE.marginX, headingY, 3.5, headingBoxH, 2)
        .fill(BRAND.magenta);
    });

    addTaggedText("H2", section.heading, {
      x: PAGE.marginX + 12,
      y: headingY + 5.5,
      width: PAGE.contentWidth - 22,
      size: 10.5,
      bold: true,
      color: BRAND.plum,
      lineGap: 2,
    });
    doc.y = headingY + headingBoxH + 8;

    for (const point of section.points) {
      doc.font("Body").fontSize(9.5);
      const pointH = doc.heightOfString(point, { width: pointWidth, lineGap: 2.5 });
      ensureSpace(pointH + 6);
      const pointY = doc.y;
      drawArtifact(() => {
        doc
          .circle(PAGE.marginX + 7, pointY + 6.5, 2.3)
          .fill(BRAND.magenta);
      });
      addTaggedText("P", point, {
        x: PAGE.marginX + bulletIndent,
        y: pointY,
        width: pointWidth,
        size: 9.5,
        color: BRAND.ink,
        lineGap: 2.5,
      });
      doc.y = pointY + pointH + 6;
    }

    doc.y += 6;
  }

  // --- 7. TARJETA FINAL DE CONTACTO CADO + AVISO BIOÉTICO ---
  const contactTitle = "Contacto y orientación CADO Odontología";
  const contactDetails = `${CLINIC.phones[0].name}: ${CLINIC.phones[0].display} · ${CLINIC.address}`;
  const disclaimerLine = "Material educativo de CADO Odontología. No sustituye la evaluación presencial ni las indicaciones individuales de tu profesional.";

  const cardTextWidth = PAGE.contentWidth - 28;
  doc.font("Heading").fontSize(9);
  const contactTitleH = doc.heightOfString(contactTitle, { width: cardTextWidth, lineGap: 1.5 });
  doc.font("Heading").fontSize(8.2);
  const contactDetailsH = doc.heightOfString(contactDetails, { width: cardTextWidth, lineGap: 1.5 });
  doc.font("Body").fontSize(7.8);
  const disclaimerH = doc.heightOfString(disclaimerLine, { width: cardTextWidth, lineGap: 1.5 });
  const cardH = contactTitleH + contactDetailsH + disclaimerH + 22;

  ensureSpace(cardH + 6);
  const cardY = doc.y + 4;
  drawArtifact(() => {
    doc
      .roundedRect(PAGE.marginX, cardY, PAGE.contentWidth, cardH, 8)
      .fillAndStroke(BRAND.lavender, BRAND.lavenderBorder);
    doc
      .roundedRect(PAGE.marginX, cardY, 4, cardH, 2)
      .fill(BRAND.plum);
  });

  addTaggedText("P", contactTitle, {
    x: PAGE.marginX + 14,
    y: cardY + 9,
    width: cardTextWidth,
    size: 9,
    bold: true,
    color: BRAND.plum,
    lineGap: 1.5,
  });
  addTaggedText("P", contactDetails, {
    x: PAGE.marginX + 14,
    y: cardY + 11 + contactTitleH,
    width: cardTextWidth,
    size: 8.2,
    bold: true,
    color: BRAND.magentaDeep,
    lineGap: 1.5,
  });
  addTaggedText("P", disclaimerLine, {
    x: PAGE.marginX + 14,
    y: cardY + 14 + contactTitleH + contactDetailsH,
    width: cardTextWidth,
    size: 7.8,
    color: BRAND.muted,
    lineGap: 1.5,
  });

  root.end();

  // --- 8. MARCO SUPERIOR, ENCABEZADO DE CONTINUACIÓN Y PIE DE PÁGINA ---
  const range = doc.bufferedPageRange();
  for (let i = 0; i < range.count; i++) {
    doc.switchToPage(i);
    const prevTopMargin = doc.page.margins.top;
    const prevBottomMargin = doc.page.margins.bottom;
    doc.page.margins.top = 0;
    doc.page.margins.bottom = 0;

    doc.markContent("Artifact", { type: "Pagination", attached: ["Top", "Bottom"] });
    doc.save();

    // Franja superior bicolor de marca CADO
    const splitX = PAGE.width * 0.65;
    doc.rect(0, 0, splitX, 6).fill(BRAND.plum);
    doc.rect(splitX, 0, PAGE.width - splitX, 6).fill(BRAND.magenta);

    // Encabezado sutil de continuación en páginas 2+
    if (i > 0) {
      doc
        .font("Heading")
        .fontSize(7.5)
        .fillColor(BRAND.magenta)
        .text("CADO ODONTOLOGÍA", PAGE.marginX, 16, {
          characterSpacing: 0.6,
          lineBreak: false,
        });
      doc
        .font("Body")
        .fontSize(7.5)
        .fillColor(BRAND.muted)
        .text(guide.titulo, PAGE.marginX + 125, 16, {
          width: PAGE.contentWidth - 125,
          align: "right",
          ellipsis: true,
          lineBreak: false,
        });
      doc
        .moveTo(PAGE.marginX, 30)
        .lineTo(PAGE.width - PAGE.marginX, 30)
        .lineWidth(0.75)
        .strokeColor(BRAND.border)
        .stroke();
    }

    // Línea separadora y pie de página
    const footerRuleY = 794;
    doc
      .moveTo(PAGE.marginX, footerRuleY)
      .lineTo(PAGE.width - PAGE.marginX, footerRuleY)
      .lineWidth(0.75)
      .strokeColor(BRAND.border)
      .stroke();

    doc
      .font("Body")
      .fontSize(7.5)
      .fillColor(BRAND.muted)
      .text("CADO · Centro Avanzado de Dolor Orofacial · www.cadocalama.cl", PAGE.marginX, footerRuleY + 8, {
        lineBreak: false,
      });

    doc
      .font("Heading")
      .fontSize(7.5)
      .fillColor(BRAND.magentaDeep)
      .text(`Página ${i + 1} de ${range.count}`, PAGE.marginX, footerRuleY + 8, {
        width: PAGE.contentWidth,
        align: "right",
        lineBreak: false,
      });

    // Franja inferior sutil
    doc.rect(0, PAGE.height - 4, PAGE.width, 4).fill(BRAND.plum);

    doc.restore();
    doc.endMarkedContent();
    doc.page.margins.top = prevTopMargin;
    doc.page.margins.bottom = prevBottomMargin;
  }

  doc.end();
  return { bytes: await finished, pages: range.count };
}

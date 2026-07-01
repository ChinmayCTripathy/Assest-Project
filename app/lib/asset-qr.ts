export type AssetQrData = {
  assetId?: string;
  name?: string;
  type?: string;
  category?: string;
  location?: string;
  status?: string;
  value?: string;
  quantity?: string | number;
  serialNumber?: string;
  model?: string;
  batchNumber?: string;
  batchDate?: string;
  district?: string;
  block?: string;
  rawText: string;
};

type AssetQrInput = Omit<AssetQrData, "rawText"> & {
  id?: string;
  qty?: string | number;
  serial?: string;
  tag?: string;
};

const cleanText = (value?: string | number | null) => {
  if (value === null || value === undefined) return undefined;
  const text = String(value).trim();
  return text || undefined;
};

const normalizeObject = (source: Record<string, unknown>, rawText: string): AssetQrData => {
  const quantityValue = cleanText(
    source.quantity as string | number | undefined
      ?? source.qty as string | number | undefined
  );

  return {
    assetId: cleanText(source.assetId as string | undefined)
      ?? cleanText(source.id as string | undefined)
      ?? cleanText(source.tag as string | undefined),
    name: cleanText(source.name as string | undefined),
    type: cleanText(source.type as string | undefined),
    category: cleanText(source.category as string | undefined),
    location: cleanText(source.location as string | undefined),
    status: cleanText(source.status as string | undefined),
    value: cleanText(source.value as string | undefined),
    quantity: quantityValue,
    serialNumber: cleanText(source.serialNumber as string | undefined)
      ?? cleanText(source.serial as string | undefined),
    model: cleanText(source.model as string | undefined),
    batchNumber: cleanText(source.batchNumber as string | undefined)
      ?? cleanText(source.batch as string | undefined),
    batchDate: cleanText(source.batchDate as string | undefined),
    district: cleanText(source.district as string | undefined),
    block: cleanText(source.block as string | undefined),
    rawText,
  };
};

export const buildAssetQrPayload = (input: AssetQrInput) => {
  const payload = {
    assetId: cleanText(input.assetId) ?? cleanText(input.id) ?? cleanText(input.tag),
    name: cleanText(input.name),
    type: cleanText(input.type),
    category: cleanText(input.category),
    location: cleanText(input.location),
    status: cleanText(input.status),
    value: cleanText(input.value),
    quantity: cleanText(input.quantity) ?? cleanText(input.qty),
    serialNumber: cleanText(input.serialNumber) ?? cleanText(input.serial),
    model: cleanText(input.model),
    batchNumber: cleanText(input.batchNumber),
    batchDate: cleanText(input.batchDate),
    district: cleanText(input.district),
    block: cleanText(input.block),
  };

  return JSON.stringify(
    Object.fromEntries(Object.entries(payload).filter(([, value]) => value))
  );
};

export const parseAssetQrPayload = (rawValue: string): AssetQrData => {
  const rawText = rawValue.trim();
  if (!rawText) {
    return { rawText: "" };
  }

  try {
    const parsed = JSON.parse(rawText);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return normalizeObject(parsed as Record<string, unknown>, rawText);
    }
  } catch {
    // Fall through to legacy text parsing.
  }

  const lineData: Record<string, string> = {};

  rawText.split("\n").forEach((line) => {
    const trimmed = line.trim();
    const colonIndex = trimmed.indexOf(":");
    if (colonIndex === -1) return;

    const key = trimmed.slice(0, colonIndex).trim().toLowerCase();
    const value = trimmed.slice(colonIndex + 1).trim();
    if (!value) return;

    lineData[key] = value;
  });

  const parsedFromLines = normalizeObject(
    {
      assetId: lineData["asset id"] ?? lineData.id ?? lineData.tag,
      name: lineData.name,
      type: lineData.type,
      category: lineData.category,
      location: lineData.location,
      status: lineData.status,
      value: lineData["value per unit"] ?? lineData.value ?? lineData.price ?? lineData.amount,
      quantity: lineData.quantity ?? lineData.qty,
      serialNumber: lineData["serial number"] ?? lineData.serial,
      model: lineData.model,
      batchNumber: lineData["batch number"] ?? lineData.batch,
      batchDate: lineData["batch date"],
      district: lineData.district,
      block: lineData.block,
    },
    rawText
  );

  if (Object.values(parsedFromLines).some((value) => value && value !== rawText)) {
    return parsedFromLines;
  }

  const assetIdMatch = rawText.match(/AST-[\w-]+/i);

  return {
    assetId: assetIdMatch?.[0],
    rawText,
  };
};

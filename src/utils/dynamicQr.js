// Companies opted into the rotating visitor QR. All others keep the static QR.
export const DYNAMIC_QR_COMPANY_IDS = [56, 57];

export const isDynamicQrCompany = (companyId) =>
  companyId !== null &&
  companyId !== undefined &&
  companyId !== "" &&
  DYNAMIC_QR_COMPANY_IDS.includes(Number(companyId));

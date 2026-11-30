export const TYPES = [
  "노말", "불꽃", "물", "전기", "풀", "얼음", "격투", "독", "땅",
  "비행", "에스퍼", "벌레", "바위", "고스트", "드래곤", "악", "강철", "페어리",
] as const;

const COLORS: Record<string, string> = {
  노말: "#9fa19f",
  불꽃: "#e62829",
  물: "#2980ef",
  전기: "#f2c00e",
  풀: "#3fa129",
  얼음: "#3dcef3",
  격투: "#ff8000",
  독: "#9141cb",
  땅: "#915121",
  비행: "#81b9ef",
  에스퍼: "#ef4179",
  벌레: "#91a119",
  바위: "#afa981",
  고스트: "#704170",
  드래곤: "#5060e1",
  악: "#624d4e",
  강철: "#60a1b8",
  페어리: "#ef70ef",
};

export function typeColor(type: string): string {
  return COLORS[type] ?? "#71717a";
}

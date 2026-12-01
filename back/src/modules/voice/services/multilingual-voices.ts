export const MULTILINGUAL_VOICES = [
  ['zh-CN-XiaoxiaoNeural', 'Xiaoxiao', 'zh-CN', 'female'],
  ['zh-CN-XiaoyiNeural', 'Xiaoyi', 'zh-CN', 'female'],
  ['zh-CN-YunxiNeural', 'Yunxi', 'zh-CN', 'male'],
  ['zh-CN-YunyangNeural', 'Yunyang', 'zh-CN', 'male'],
  ['zh-CN-YunjianNeural', 'Yunjian', 'zh-CN', 'male'],
  ['zh-CN-YunxiaNeural', 'Yunxia', 'zh-CN', 'male'],
  ['ko-KR-SunHiNeural', 'SunHi', 'ko-KR', 'female'],
  ['ko-KR-InJoonNeural', 'InJoon', 'ko-KR', 'male'],
  ['ko-KR-HyunsuMultilingualNeural', 'Hyunsu', 'ko-KR', 'male'],
  ['vi-VN-HoaiMyNeural', 'Hoai My', 'vi-VN', 'female'],
  ['vi-VN-NamMinhNeural', 'Nam Minh', 'vi-VN', 'male'],
].map(([id,name,languageCode,gender])=>({id,key:'edge:'+id,name,languageCode,gender:gender as 'male'|'female',provider:'edge' as const,isDefault:false}));

export type VoicePreferences = Record<string,string>;
export const languageGroup = (code: string) => code.toLowerCase().split('-')[0];

export function sampleText(code: string): string {
  switch(languageGroup(code)) {
    case 'zh': return '\u4f60\u597d\uff01\u4eca\u5929\u662f\u5b66\u4e60\u65b0\u77e5\u8bc6\u7684\u597d\u65e5\u5b50\u3002';
    case 'ko': return '\uc548\ub155\ud558\uc138\uc694. \uc624\ub298\ub3c4 \uc0c8\ub85c\uc6b4 \ub2e8\uc5b4\ub97c \ubc30\uc6cc \ubd05\uc2dc\ub2e4.';
    case 'vi': return 'Xin ch\u00e0o! H\u00f4m nay l\u00e0 m\u1ed9t ng\u00e0y tuy\u1ec7t v\u1eddi \u0111\u1ec3 h\u1ecdc t\u1eeb m\u1edbi.';
    default: return 'Take a moment to listen. The morning train is just around the corner.';
  }
}

export function inferLanguage(text:string, currentGroup:string, hint?:unknown):string {
  if(typeof hint==='string' && /^(en|zh|ko|vi)(?:-|$)/i.test(hint))return languageGroup(hint);
  if(/[\u1100-\u11ff\u3130-\u318f\uac00-\ud7af]/u.test(text))return 'ko';
  if(/\p{Script=Han}/u.test(text))return 'zh';
  if(/[\u0110\u0111]/u.test(text)||/[\u0300\u0301\u0303\u0309\u0323\u0302\u0306\u031b]/u.test(text.normalize('NFD')))return 'vi';
  return currentGroup==='vi'?'vi':'en';
}

export type WeatherKind = 'rain' | 'snow' | 'clear' | 'cloudy';

/**
 * 서버 날씨 요약(기상청 강수형태·하늘상태를 회원 언어로 옮긴 문구)을 종류로 바꾼다.
 * 서버 KmaWeatherSupport의 toWeatherSummary·WEATHER_SUMMARY_EN·WEATHER_SUMMARY_JA와 맞춘다.
 * 비와 눈이 섞이면 우산이 필요하므로 비로 본다.
 */
const KINDS: Record<string, WeatherKind> = {
  비: 'rain',
  '비/눈': 'rain',
  소나기: 'rain',
  눈: 'snow',
  맑음: 'clear',
  '구름 많음': 'cloudy',
  흐림: 'cloudy',
  Rain: 'rain',
  'Rain/Snow': 'rain',
  Showers: 'rain',
  Snow: 'snow',
  Clear: 'clear',
  'Mostly Cloudy': 'cloudy',
  Cloudy: 'cloudy',
  雨: 'rain',
  '雨/雪': 'rain',
  にわか雨: 'rain',
  雪: 'snow',
  晴れ: 'clear',
  曇りがち: 'cloudy',
  曇り: 'cloudy',
};

export const weatherKind = (summary: string): WeatherKind | undefined => KINDS[summary.trim()];

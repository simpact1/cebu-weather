import { useEffect, useState } from "react";

// 홈페이지 "최신 정보" 중 날씨앱에 띄우라고 표시한 글(weather: true)을 보여 줍니다.
// 홈페이지에서 글을 종료(ended: true)로 바꾸면 여기서도 사라집니다.
const NEWS_API = "https://cebuplanner.com/api/news";

type NewsItem = { title: string; summary: string; date: string; url: string };

export default function NewsBanner() {
  const [items, setItems] = useState<NewsItem[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    fetch(NEWS_API, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { items?: NewsItem[] } | null) => setItems(data?.items ?? []))
      .catch(() => {
        // 소식을 못 불러와도 날씨 화면은 그대로 보여 줍니다
      });
    return () => controller.abort();
  }, []);

  if (items.length === 0) return null;

  return (
    <aside className="news-banner" aria-label="세부 여행 최신 소식">
      {items.map((item) => (
        <a
          key={item.url}
          className="news-banner__item"
          href={item.url}
          target="_blank"
          rel="noopener"
        >
          <span className="news-banner__label">🌋 여행 최신 소식 · {item.date}</span>
          <strong className="news-banner__title">{item.title}</strong>
          <span className="news-banner__summary">{item.summary}</span>
          <span className="news-banner__more">자세히 보기 →</span>
        </a>
      ))}
    </aside>
  );
}

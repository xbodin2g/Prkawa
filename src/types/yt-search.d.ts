declare module 'yt-search' {
  export interface YtSearchVideo {
    videoId: string;
    title: string;
    url: string;
    seconds: number;
    timestamp: string;
    thumbnail?: string;
    author?: {
      name?: string;
      url?: string;
    };
  }

  export interface YtSearchResponse {
    videos: YtSearchVideo[];
  }

  export default function yts(query: string): Promise<YtSearchResponse>;
}

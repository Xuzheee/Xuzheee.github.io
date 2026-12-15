import rss from "@astrojs/rss";
import { writingDescription, writingTitle } from "../lib/writing";
import { getCollection } from "astro:content";
import createSlug from "../lib/createSlug";

export async function GET() {
  const blog = await getCollection("blog");
  blog.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());
  return rss({
    title: `${writingTitle} · Mori`,
    description: writingDescription,
    site: import.meta.env.SITE,
    items: blog.map((post) => ({
      title: post.data.title,
      pubDate: post.data.pubDate,
      description: post.data.description,
      link: `/blog/${createSlug(post.data.title, post.slug)}/`,
    })),
  });
}

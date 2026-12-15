// Applies to every template in src/. Gives each page its address, and drops pages
// that the editors have switched off in content/navigation.yml.
export default {
  eleventyComputed: {
    permalink: (data) => {
      if (!data.slug) return undefined;
      const entry = (data.navigation?.items || []).find((i) => i.page === data.page_id);
      if (entry && String(entry.visible) === "false") return false;
      return "/" + data.slug;
    },
  },
};

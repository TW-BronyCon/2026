<script setup lang="ts">
import {
  ARCHIVE_SITE_URL,
  getShareBaseUrl,
  toShareImageUrl,
} from "~/utils/site";

const { t, locale } = useI18n();
const config = useRuntimeConfig();
const { baseURL } = config.app;
const shareBase = getShareBaseUrl(config.public.siteOrigin, baseURL);
const shareImage = toShareImageUrl(shareBase);

const localeHead = useLocaleHead({ seo: true });
useHead(() => ({
  ...localeHead.value,
  link: localeHead.value.link?.map((link) =>
    link.href === ARCHIVE_SITE_URL
      ? { ...link, href: `${ARCHIVE_SITE_URL}/` }
      : link,
  ),
}));

useHead({
  htmlAttrs: {
    lang: computed(() => (locale.value === "en" ? "en" : "zh-Hant")),
  },
  titleTemplate: (title) =>
    title ? `${t("seo.ogSiteName")} - ${title}` : t("seo.ogSiteName"),
  meta: [{ name: "format-detection", content: "telephone=no" }],
  link: [
    { rel: "icon", type: "image/x-icon", href: `${baseURL}favicon.ico` },
    { rel: "preconnect", href: "https://fonts.googleapis.com" },
    { rel: "preconnect", href: "https://fonts.gstatic.com", crossorigin: "" },
    {
      rel: "stylesheet",
      href: "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css",
    },
    {
      rel: "stylesheet",
      href: "https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@100..900&display=swap",
    },
  ],
  script: [
    {
      src: "https://www.googletagmanager.com/gtag/js?id=G-QN69QWDCDV",
      async: true,
    },
    {
      innerHTML: `
        window.dataLayer = window.dataLayer || [];
        function gtag(){dataLayer.push(arguments);}
        gtag('js', new Date());
        gtag('config', 'G-QN69QWDCDV');
      `,
      type: "text/javascript",
    },
  ],
});

useSeoMeta({
  title: () => t("seo.title"),
  description: () => t("seo.description"),
  ogSiteName: () => t("seo.ogSiteName"),
  ogType: "website",
  ogUrl: shareBase,
  ogDescription: () => t("seo.description"),
  ogImage: shareImage,
  ogImageAlt: () => t("seo.shareImageAlt"),
  ogImageWidth: 1200,
  ogImageHeight: 630,
  ogTitle: () => t("seo.ogSiteName"),
  twitterTitle: () => t("seo.ogSiteName"),
  twitterDescription: () => t("seo.description"),
  twitterCard: "summary_large_image",
  twitterImage: shareImage,
  twitterImageAlt: () => t("seo.shareImageAlt"),
});
</script>

<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>

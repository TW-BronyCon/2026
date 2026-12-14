import { toValue, type MaybeRefOrGetter } from "vue";
import { getShareBaseUrl, toShareImageUrl, toShareUrl } from "~/utils/site";

export function usePageSeo(options: {
  title: MaybeRefOrGetter<string>;
  description: MaybeRefOrGetter<string>;
  image?: MaybeRefOrGetter<string | null | undefined>;
  originalImageSize?: boolean;
}): void {
  const route = useRoute();
  const { t } = useI18n();
  const config = useRuntimeConfig();
  const shareBase = getShareBaseUrl(
    config.public.siteOrigin,
    config.app.baseURL,
  );
  const title = () => toValue(options.title);
  const description = () => toValue(options.description);
  const imageSource = computed(() => toValue(options.image));
  const image = computed(() => toShareImageUrl(shareBase, imageSource.value));
  const imageAlt = computed(() =>
    imageSource.value ? null : t("seo.shareImageAlt"),
  );

  useSeoMeta({
    title,
    ogTitle: title,
    twitterTitle: title,
    description,
    ogDescription: description,
    twitterDescription: description,
    ogImage: image,
    ogImageAlt: imageAlt,
    twitterImage: image,
    twitterImageAlt: imageAlt,
    ogUrl: () => toShareUrl(shareBase, route.path),
    ...(options.originalImageSize
      ? { ogImageWidth: null, ogImageHeight: null }
      : {}),
  });
}

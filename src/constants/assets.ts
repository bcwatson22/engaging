import type { Logo } from '@/components/atoms/Logo/Logo';
import type { Mugshot } from '@/components/organisms/Mugshot/Mugshot';

import { siteName } from './common';

/* The handful of CMS asset URLs that client components need synchronously.
   Held here rather than read from a CMS dump so that no page pulls a whole
   content blob into its client bundle just to render a logo or a fallback. */

const assetHost = 'https://eu-west-2.graphassets.com/clua49x6o2fv607l98axy16wb';

type Asset = NonNullable<Logo['logoDarkBackground']>;

const logoDarkBackground: Asset = {
  id: 'cm2lwgbp33vv606mh2a0o6uuu',
  url: `${assetHost}/resize=fit:scale,width:896/output=format:webp/cm60oelf4h2g007js2owzxjwv`,
};

const logoLightBackground: Asset = {
  id: 'cm2lwg36w435m08l6trm5axhg',
  url: `${assetHost}/resize=fit:scale,width:896/output=format:webp/cm60obbpqh36k07js1noabjnu`,
};

const mugshot: Pick<Mugshot, 'heading'> & { image: Asset } = {
  image: {
    id: 'cm3h7t43hbj9507l75xvox8oj',
    url: `${assetHost}/resize=fit:scale,width:768/output=format:webp/cm3h7t43hbj9607l7ggon7yd6`,
  },
  heading: siteName,
};

export { logoDarkBackground, logoLightBackground, mugshot };

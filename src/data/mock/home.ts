import type { Home } from '../../queries/home.ts';

export const mockHome = {
  id: 'home',
  meta: {
    id: 'meta',
    title: 'Engaging Engineering',
    description:
      'Contract expertise for Next, Node, React Native and Typescript projects',
    keywords: [
      'Billy Watson',
      'Engaging Engineering',
      'Sheffield',
      'Contract',
      'Software Engineer',
      'JavaScript',
      'TypeScript',
      'React',
      'Next',
      'Node',
    ],
  },
  mugshot: {
    id: 'mugshot',
    image: {
      id: 'portrait',
      url: 'https://eu-west-2.graphassets.com/clua49x6o2fv607l98axy16wb/cm3h7t43hbj9607l7ggon7yd6',
    },
    heading: 'Billy Watson',
    description: 'Intit just',
    links: [
      {
        id: 'cv',
        text: 'CV',
        target: 'https://engaging.engineering/cv',
        icon: 'Document',
      },
      {
        id: 'github',
        text: 'Github',
        target: 'https://github.com/bcwatson22/engaging',
        icon: 'Repo',
      },
      {
        id: 'linkedin',
        text: 'LinkedIn',
        target: 'https://linkedin.com/in/watsonbilly',
        icon: 'Profile',
      },
    ],
  },
  technologies: [
    {
      id: 'next',
      name: 'Next',
      icon: {
        id: 'next-icon',
        url: 'https://eu-west-2.graphassets.com/clua49x6o2fv607l98axy16wb/cm3h83ncpbi5h07mpb71mbnfy',
      },
    },
    {
      id: 'node',
      name: 'Node',
      icon: {
        id: 'node-icon',
        url: 'https://eu-west-2.graphassets.com/clua49x6o2fv607l98axy16wb/cm3h843reblgj07l7ngxmszpx',
      },
    },
    {
      id: 'react',
      name: 'React // React Native',
      icon: {
        id: 'react-icon',
        url: 'https://eu-west-2.graphassets.com/clua49x6o2fv607l98axy16wb/cm3h84lj1biet07mpoeitm8h8',
      },
    },
    {
      id: 'typescript',
      name: 'TypeScript',
      icon: {
        id: 'typescript-icon',
        url: 'https://eu-west-2.graphassets.com/clua49x6o2fv607l98axy16wb/cm3h857ombalp07mnsaxn1xzp',
      },
    },
    {
      id: 'graphql',
      name: 'GraphQL',
      icon: {
        id: 'graphql-icon',
        url: 'https://eu-west-2.graphassets.com/clua49x6o2fv607l98axy16wb/cm3h862c7baty07mnczjsadoq',
      },
    },
    {
      id: 'jest',
      name: 'Jest',
      icon: {
        id: 'jest-icon',
        url: 'https://eu-west-2.graphassets.com/clua49x6o2fv607l98axy16wb/cm3h86gz6blv007l7e726wbvu',
      },
    },
    {
      id: 'playwright',
      name: 'Playwright',
      icon: {
        id: 'playwright-icon',
        url: 'https://eu-west-2.graphassets.com/clua49x6o2fv607l98axy16wb/cm3h879tubiqx07mptawhig5m',
      },
    },
    {
      id: 'tailwind',
      name: 'Tailwind',
      icon: {
        id: 'tailwind-icon',
        url: 'https://eu-west-2.graphassets.com/clua49x6o2fv607l98axy16wb/cm3h87lylbm0a07l7j1a78y0z',
      },
    },
    {
      id: 'storybook',
      name: 'Storybook',
      icon: {
        id: 'storybook-icon',
        url: 'https://eu-west-2.graphassets.com/clua49x6o2fv607l98axy16wb/cm3h88505bm3907l7jinkkk9h',
      },
    },
    {
      id: 'vue',
      name: 'Vue',
      icon: {
        id: 'vue-icon',
        url: 'https://eu-west-2.graphassets.com/clua49x6o2fv607l98axy16wb/cm3h89j0gbj7j07mpzag997pa',
      },
    },
    {
      id: 'angular',
      name: 'Angular',
      icon: {
        id: 'angular-icon',
        url: 'https://eu-west-2.graphassets.com/clua49x6o2fv607l98axy16wb/cm3h88jb6biwu07mp971sdd35',
      },
    },
    {
      id: 'figma',
      name: 'Figma',
      icon: {
        id: 'figma-icon',
        url: 'https://eu-west-2.graphassets.com/clua49x6o2fv607l98axy16wb/cm3h8df1pbnk807l753crs4ry',
      },
    },
  ],
} satisfies Home;

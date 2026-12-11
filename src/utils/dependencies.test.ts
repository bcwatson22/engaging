import {
  applied,
  changeBetween,
  jsonFrom,
  planFrom,
  summarise,
  typesFollowRuntime,
  type Outdated,
} from './dependencies';

/* A patch to Next and a minor to Vitest, the bumps the routine applies. */
const nextCurrent = '16.3.0';
const nextLatest = '16.3.5';
const vitestCurrent = '4.1.10';

/* Shaped like `pnpm outdated --format json`, which reports wanted alongside
   current — always equal here, because the versions are pinned exactly. */
const setup = (over: Record<string, Partial<Outdated>> = {}) => {
  const outdated: Record<string, Outdated> = {
    next: {
      current: nextCurrent,
      latest: nextLatest,
      dependencyType: 'dependencies',
    },
    vitest: {
      current: vitestCurrent,
      latest: '4.2.0',
      dependencyType: 'devDependencies',
    },
    typescript: {
      current: '7.0.2',
      latest: '8.0.0',
      dependencyType: 'devDependencies',
    },
  };

  for (const [name, fields] of Object.entries(over))
    outdated[name] = { ...outdated[name], ...fields } as Outdated;

  return { outdated };
};

describe('changeBetween', () => {
  it.each([
    { from: nextCurrent, to: nextLatest, change: 'patch' },
    { from: vitestCurrent, to: '4.2.0', change: 'minor' },
    { from: '7.0.2', to: '8.0.0', change: 'major' },
    { from: '0.63.0', to: '0.64.0', change: 'minor' },
  ])('reads $from → $to as $change', ({ from, to, change }) => {
    expect(changeBetween(from, to)).toBe(change);
  });

  /* Versions in the wild carry prefixes even when the pin does not. */
  it('ignores a range prefix', () => {
    expect(changeBetween(`^${nextCurrent}`, nextLatest)).toBe('patch');
  });

  /* Not every registry entry is three numbers. A version missing its minor,
     or unreadable altogether, has to land somewhere defined rather than on
     NaN — and the safe landing is the bump that gets held back. */
  it.each([
    { from: '16', to: '17', change: 'major' },
    { from: '16', to: '16.1', change: 'minor' },
    { from: '', to: '1.0.0', change: 'major' },
  ])('copes with $from → $to', ({ from, to, change }) => {
    expect(changeBetween(from, to)).toBe(change);
  });
});

describe('jsonFrom', () => {
  /* Observed on the first real run: pnpm put an unsupported-engine warning on
     stdout above the JSON, and the script died parsing its own output. */
  it('reads the JSON out of output a warning came first in', () => {
    /* Verbatim from the first run: the warning carries braces of its own, so
       taking the first brace in the output finds the wrong one. */
    const output = ` WARN  Unsupported engine: wanted: {"node":"^24.0.0"} (current: {"node":"v22.21.0"})\n{\n  "next": {"current":"${nextCurrent}","latest":"${nextLatest}"}\n}`;

    expect(jsonFrom(output).next?.latest).toBe(nextLatest);
  });

  it('reads plain JSON', () => {
    expect(jsonFrom('{"next":{"current":"1.0.0"}}').next?.current).toBe(
      '1.0.0',
    );
  });

  /* Nothing outdated is a quiet, ordinary month, not a parse error. */
  it('treats output with no object as nothing outdated', () => {
    expect(jsonFrom(' WARN  something\n')).toEqual({});
  });

  it('treats a stray closing brace as nothing outdated', () => {
    expect(jsonFrom('} nonsense')).toEqual({});
  });
});

describe('planFrom', () => {
  it('applies patch and minor bumps', () => {
    const { outdated } = setup();

    expect(summarise(planFrom(outdated).apply)).toEqual([
      `next ${nextCurrent} → ${nextLatest} (patch)`,
      `vitest ${vitestCurrent} → 4.2.0 (minor)`,
    ]);
  });

  /* A major is a promise the author has broken something, which is a
     changelog to read rather than a number to raise. */
  it('holds a major back for a person', () => {
    const { outdated } = setup();

    expect(summarise(planFrom(outdated).hold)).toEqual([
      'typescript 7.0.2 → 8.0.0 (major)',
    ]);
  });

  it('ignores a package already at its latest', () => {
    const { outdated } = setup({ next: { latest: nextCurrent } });

    expect(planFrom(outdated).apply.map(({ name }) => name)).toEqual([
      'vitest',
    ]);
  });

  /* pnpm omits fields for a package it cannot resolve, and a bump to
     undefined would write "undefined" into the manifest. */
  it('skips an entry missing a version', () => {
    const { outdated } = setup({ next: { latest: undefined } });

    expect(planFrom(outdated).apply.map(({ name }) => name)).toEqual([
      'vitest',
    ]);
  });

  it('defaults a missing dependency type to dependencies', () => {
    const { outdated } = setup({ next: { dependencyType: undefined } });

    expect(planFrom(outdated).apply[0]?.dependencyType).toBe('dependencies');
  });

  /* Same order every month, so a diff between two reports is about versions
     rather than whatever order pnpm happened to answer in. */
  it('sorts by name', () => {
    const { outdated } = setup();

    expect(planFrom(outdated).apply.map(({ name }) => name)).toEqual([
      'next',
      'vitest',
    ]);
  });
});

describe('typesFollowRuntime', () => {
  const engine = '^24.0.0';
  const typesNode = '@types/node';

  /* Within the runtime's major, and the registry's latest a major past it. */
  const pinned = '24.19.2';
  const registryLatest = '26.6.6';

  /* null rather than undefined for a lookup that finds nothing, so it cannot
     fall through to the default. */
  const setupTypes = (latest?: string, found: string | null = '24.20.0') => {
    const { outdated } = setup({
      [typesNode]: {
        current: pinned,
        latest,
        dependencyType: 'devDependencies',
      },
    });
    const latestWithin = vi.fn<
      (name: string, major: number) => string | undefined
    >(() => found ?? undefined);

    return { outdated, latestWithin };
  };

  /* The case this exists for: the registry is a major ahead of the runtime,
     and the routine should take the newest types for the Node it runs. */
  it('offers the newest release within the runtime major', () => {
    const { outdated, latestWithin } = setupTypes(registryLatest);

    const plan = planFrom(typesFollowRuntime(outdated, engine, latestWithin));

    expect(latestWithin).toHaveBeenNthCalledWith(1, typesNode, 24);
    expect(summarise(plan.apply)).toContain(
      `${typesNode} ${pinned} → 24.20.0 (minor)`,
    );
    expect(plan.hold.map(({ name }) => name)).not.toContain(typesNode);
  });

  /* Already on the newest types for this Node, so there is nothing to do and
     nothing to say about it. */
  it('drops the bump when the runtime major has nothing newer', () => {
    const { outdated, latestWithin } = setupTypes(registryLatest, pinned);

    const plan = planFrom(typesFollowRuntime(outdated, engine, latestWithin));

    expect([...plan.apply, ...plan.hold].map(({ name }) => name)).not.toContain(
      typesNode,
    );
  });

  it('leaves a bump within the runtime major to the registry', () => {
    const { outdated, latestWithin } = setupTypes('24.21.0');

    expect(typesFollowRuntime(outdated, engine, latestWithin)).toBe(outdated);
    expect(latestWithin).toHaveBeenCalledTimes(0);
  });

  /* A failed lookup must not lose the bump: holding it back keeps it in front
     of a person. */
  it('holds the major back when the lookup finds nothing', () => {
    const { outdated, latestWithin } = setupTypes(registryLatest, null);

    const plan = planFrom(typesFollowRuntime(outdated, engine, latestWithin));

    expect(summarise(plan.hold)).toContain(
      `${typesNode} ${pinned} → ${registryLatest} (major)`,
    );
  });

  it('leaves everything alone without an engine to follow', () => {
    const { outdated, latestWithin } = setupTypes(registryLatest);

    expect(typesFollowRuntime(outdated, undefined, latestWithin)).toBe(
      outdated,
    );
    expect(latestWithin).toHaveBeenCalledTimes(0);
  });

  it('leaves everything alone when @types/node is not outdated', () => {
    const { outdated, latestWithin } = setupTypes(undefined);

    expect(typesFollowRuntime(outdated, engine, latestWithin)).toBe(outdated);
    expect(latestWithin).toHaveBeenCalledTimes(0);
  });
});

describe('applied', () => {
  const react = '19.2.8';

  const manifest = () => ({
    name: 'engaging',
    dependencies: { next: nextCurrent, react },
    devDependencies: { vitest: vitestCurrent },
  });

  it('writes the exact version, with no range prefix', () => {
    const { outdated } = setup();

    const next = applied(manifest(), planFrom(outdated).apply);

    expect(next.dependencies).toEqual({ next: nextLatest, react });
    expect(next.devDependencies).toEqual({ vitest: '4.2.0' });
  });

  it('leaves the original manifest alone', () => {
    const original = manifest();
    const { outdated } = setup();

    applied(original, planFrom(outdated).apply);

    expect(original.dependencies.next).toBe(nextCurrent);
  });

  /* A package pnpm reports under one section while package.json keeps it in
     another must not be invented into the wrong one. */
  it('ignores a package that is not in the section it claims', () => {
    const next = applied(manifest(), [
      {
        name: 'sharp',
        from: '0.35.4',
        to: '0.35.5',
        change: 'patch',
        dependencyType: 'dependencies',
      },
    ]);

    expect(next.dependencies).toEqual({ next: nextCurrent, react });
  });

  it('ignores a section the manifest does not have', () => {
    const next = applied(manifest(), [
      {
        name: 'anything',
        from: '1.0.0',
        to: '1.0.1',
        change: 'patch',
        dependencyType: 'peerDependencies',
      },
    ]);

    expect(next).toEqual(manifest());
  });
});

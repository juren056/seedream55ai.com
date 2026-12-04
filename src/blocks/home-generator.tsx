import type { ComponentProps } from 'react';

import { launchImageRoot, launchRecipes } from '@/config/seedream-launch';
import type {
  HomeWorkflowConfig,
  HomeWorkflowItem,
} from '@/lib/home-workflows';
import { seedreamWorkflowsV2Enabled } from '@/lib/seedream-workflow-flags';
import { m } from '@/paraglide/messages.js';
import { BananaGenerator } from '@/components/banana-generator';

import '@/styles/generator-settings.css';

export function HomeGenerator(
  props: Omit<ComponentProps<typeof BananaGenerator>, 'homeWorkflows'>
) {
  const items: HomeWorkflowItem[] = [
    {
      id: 'create',
      label: m['home.workflows.create.label'](),
      description: m['home.workflows.create.description'](),
      example: m['home.workflows.create.example'](),
      href: '/examples',
      image: `${launchImageRoot}/${launchRecipes.product.image}`,
      prompt: launchRecipes.product.prompt,
    },
    {
      id: 'edit',
      label: m['home.workflows.portrait'](),
      description: m['home.workflows.edit.description'](),
      example: m['home.workflows.edit.example'](),
      href: '/seedream-5-5-portrait-editor',
      image: '/images/seedream55/official-editing/5.webp',
      video: '/images/seedream55/official-editing/5.mp4',
      prompt:
        'Edit the portrait while preserving the identity and facial features of the person. Change only the requested styling and background.',
    },
    {
      id: 'transparent',
      label: m['home.workflows.transparent.label'](),
      description: m['home.workflows.transparent.description'](),
      example: m['home.workflows.transparent.example'](),
      href: '/seedream-5-5-transparent-png',
      image: '/images/seedream55/official-transparency/6.webp',
      video: '/images/seedream55/official-transparency/6.mp4',
      prompt:
        'Create a finely detailed feather with delicate translucent edges, isolated on a transparent background.',
    },
    {
      id: 'references',
      label: m['home.workflows.references.label'](),
      description: m['home.workflows.references.description'](),
      example: m['home.workflows.references.example'](),
      href: '/seedream-5-5-portrait-editor',
      image: `${launchImageRoot}/${launchRecipes.portrait.image}`,
      prompt:
        'Use the uploaded images according to their assigned reference roles. Preserve relevant subject identity and combine the requested visual direction.',
    },
    {
      id: 'product',
      label: m['home.workflows.product.label'](),
      description: m['home.workflows.product.description'](),
      example: m['home.workflows.product.example'](),
      href: '/product-image-set-generator',
      image: '/images/seedream55/official-editing/7.webp',
      video: '/images/seedream55/official-editing/7.mp4',
      prompt:
        'Keep the product silhouette, label and materials consistent. Use clear commercial lighting and a composition suited to the selected scene.',
    },
    {
      id: 'character',
      label: m['home.workflows.character.label'](),
      description: m['home.workflows.character.description'](),
      example: m['home.workflows.character.example'](),
      href: '/transparent-sticker-generator',
      image: '/images/seedream55/official-transparency/5.webp',
      video: '/images/seedream55/official-transparency/5.mp4',
      prompt:
        'Create a set of expressive character stickers with a consistent visual style, each isolated on a transparent background.',
    },
  ];
  const config: HomeWorkflowConfig = {
    title: m['home.workflows.title'](),
    details: m['home.workflows.details'](),
    examples: m['home.workflows.examples'](),
    load: m['home.workflows.load'](),
    notice: m['home.workflows.notice'](),
    reference: m['home.workflows.reference'](),
    play: m['home.workflows.play'](),
    pause: m['home.workflows.pause'](),
    source: m['home.workflows.source'](),
    roles: {
      Subject: m['home.workflows.role.Subject'](),
      Product: m['home.workflows.role.Product'](),
      Outfit: m['home.workflows.role.Outfit'](),
      Scene: m['home.workflows.role.Scene'](),
      Style: m['home.workflows.role.Style'](),
      Other: m['home.workflows.role.Other'](),
    },
    items,
  };
  return (
    <BananaGenerator
      {...props}
      focusedLayout
      copy={{
        ...props.copy,
        example_applied: m['creation.example_ready'](),
        settings_auto_hint: m['generator_settings.auto_hint'](),
        settings_preset_hint: m['generator_settings.preset_hint'](),
        settings_single_output: m['generator_settings.single_output'](),
        settings_total: m['generator_settings.total'](),
        settings_checking: m['generator_settings.checking'](),
        settings_reference: m['generator_settings.reference'](),
        settings_no_extra_charge: m['generator_settings.no_extra_charge'](),
        ...(seedreamWorkflowsV2Enabled
          ? { preview_hint: m['home.workflows.hint']() }
          : {}),
      }}
      homeWorkflows={seedreamWorkflowsV2Enabled ? config : undefined}
    />
  );
}

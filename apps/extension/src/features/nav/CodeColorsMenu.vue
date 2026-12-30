<script setup lang="ts">
import { onBeforeUnmount, shallowRef, watch } from 'vue'
import { Palette } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import CodeThemeDots from '../appearance/CodeThemeDots.vue'
import { CODE_THEMES, useAppearance } from '../appearance/useAppearance'

const { codeTheme, setCodeTheme, tryCodeTheme } = useAppearance()
const open = shallowRef(false)

// The code behind takes on each set as the pointer or the arrow keys reach it, and goes back if none is picked.
watch(open, () => tryCodeTheme(''))
onBeforeUnmount(() => tryCodeTheme(''))
</script>

<template>
  <DropdownMenu v-model:open="open">
    <DropdownMenuTrigger as-child>
      <Button variant="ghost" size="icon" class="size-[30px] text-muted-foreground" aria-label="Code colors" title="Code colors">
        <Palette />
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent v-if="open" align="end" class="w-56">
      <DropdownMenuLabel class="text-xs font-medium text-muted-foreground">Code colors</DropdownMenuLabel>
      <DropdownMenuRadioGroup :model-value="codeTheme" @update:model-value="(v) => setCodeTheme(v as string)">
        <DropdownMenuRadioItem v-for="o in CODE_THEMES" :key="o.value" :value="o.value" @focus="tryCodeTheme(o.value)">
          <CodeThemeDots :name="o.value" /> {{ o.label }}
        </DropdownMenuRadioItem>
      </DropdownMenuRadioGroup>
    </DropdownMenuContent>
  </DropdownMenu>
</template>

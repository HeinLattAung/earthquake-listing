"use client";

import { useState } from "react";
import { Button } from "../../../components/ui/button.tsx";
import { SearchField } from "../../../components/ui/search-field.tsx";
import type { City } from "../../../core/cities.ts";
import type { Earthquake } from "../../../core/earthquake.ts";
import { QuakeList } from "../../../features/earthquake/quake-list.tsx";

export function SelectableList({ title, quakes, city }: { title: string; quakes: Earthquake[]; city: City }) {
  const [selected, setSelected] = useState(quakes[0]!.id);
  return (
    <QuakeList
      title={title}
      quakes={quakes}
      city={city}
      selectedId={selected}
      onSelect={(quake) => setSelected(quake.id)}
    />
  );
}

export function WaitingButton() {
  const [isWaiting, setWaiting] = useState(false);
  return (
    <Button
      isWaiting={isWaiting}
      onClick={() => {
        setWaiting(true);
        setTimeout(() => setWaiting(false), 2000);
      }}
    >
      Try again
    </Button>
  );
}

export function TownSearch({ names }: { names: string[] }) {
  const [town, setTown] = useState("");
  return (
    <SearchField
      label="Near, with suggestions"
      placeholder="Any town"
      value={town}
      suggest={(text) => names.filter((name) => name.toLowerCase().startsWith(text.trim().toLowerCase() || "-"))}
      listLabel="Suggestions"
      noMatch="No town with this name. Try a larger one nearby."
      onChoose={setTown}
    />
  );
}

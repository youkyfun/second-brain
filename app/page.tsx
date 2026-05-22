import { createClient } from "@/utils/supabase/server";

import BlockEditor from "@/components/editor/BlockEditor";
import Link from "next/link";
import CreateObjectModal from "@/components/custom/CreateBookModal";

interface PageProps {
  searchParams: Promise<{ type?: string; id?: string }>;
}

export default async function StudioDashboard({ searchParams }: PageProps) {
  const supabase = await createClient();
  const resolvedParams = await searchParams;
  const activeType = resolvedParams.type || "";

  // Pull out the active id variable parameter:
  const activeId = resolvedParams.id || "";

  // Let's grab the single object details if both parameters are live:
  let currentActiveObject = null;
  if (activeId) {
    const { data } = await supabase
      .from("objects")
      .select("*")
      .eq("id", activeId)
      .single();
    currentActiveObject = data;
  }

  // 1. Fetch all available object types for the sidebar layout
  const { data: objectTypes } = await supabase
    .from("object_types")
    .select("*")
    .order("name", { ascending: true });

  // 2. Fetch all entries belonging to the clicked type (if one is active)

  let objects: any[] = [];

  if (activeType) {
    const { data: matchedObjects } = await supabase
      .from("objects")
      .select(
        `
        *,
        object_types!inner(name)
      `,
      )
      .eq("object_types.name", activeType)
      .order("created_at", { ascending: false });

    objects = matchedObjects || [];
  }

  return (
    <div className="flex w-full h-full">
      {/* 1. SIDEBAR CONTAINER */}
      <aside className="w-64 border-r border-neutral-900 bg-neutral-900/40 flex flex-col justify-between select-none">
        <div className="p-4 space-y-6">
          <Link
            href="/"
            className="flex items-center gap-2 px-2 hover:opacity-80 transition"
          >
            <div className="w-3 h-3 rounded-full bg-emerald-500" />
            <span className="text-xs font-semibold tracking-widest text-neutral-400 uppercase">
              Studio Brain
            </span>
          </Link>

          <nav className="space-y-1">
            <span className="text-[10px] font-bold tracking-wider text-neutral-500 uppercase px-2 block mb-2">
              Object Types
            </span>
            {objectTypes?.map((type) => {
              const isSelected = activeType === type.name;
              return (
                <Link
                  key={type.id}
                  href={`/?type=${encodeURIComponent(type.name)}`}
                  className={`w-full flex items-center justify-between px-3 py-2 text-sm font-medium rounded-lg transition duration-150 ${
                    isSelected
                      ? "bg-neutral-900 text-white border border-neutral-800"
                      : "text-neutral-400 hover:bg-neutral-900/60 hover:text-white"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`text-xs ${isSelected ? "text-emerald-400" : "text-neutral-600"}`}
                    >
                      ■
                    </span>
                    <span>{type.name}s</span>
                  </div>
                </Link>
              );
            })}
          </nav>
        </div>
        <div className="p-4 border-t border-neutral-900 text-xs text-neutral-500 text-center font-mono">
          v1.0
        </div>
      </aside>

      {/* 2. DYNAMIC WORKSPACE PANEL */}
      <main className="flex-1 bg-neutral-950 flex flex-col overflow-hidden">
        {activeId && currentActiveObject ? (
          // FULLSCREEN DISTRACTION-FREE CANVAS WRAPPER VIEW
          <div className="flex-1 flex flex-col h-full">
            <header className="px-12 pt-8 flex items-center justify-between bg-neutral-950">
              <Link
                href={`/?type=${encodeURIComponent(activeType)}`}
                className="text-xs font-mono text-neutral-500 hover:text-neutral-300 flex items-center gap-2"
              >
                ← Back to {activeType} Index
              </Link>
            </header>
            <div className="px-12 pt-6 pb-2 max-w-3xl w-full mx-auto bg-neutral-950">
              <h1 className="text-4xl font-extrabold text-neutral-100 tracking-tight focus:outline-none">
                {currentActiveObject.title}
              </h1>
            </div>
            <div className="flex-1 overflow-hidden">
              <BlockEditor
                objectId={activeId}
                initialContent={currentActiveObject.blocks_content}
              />
            </div>
          </div>
        ) : activeType ? (
          <div className="p-8 overflow-y-auto h-full flex flex-col">
            <header className="flex items-center justify-between border-b border-neutral-900 pb-5 mb-8">
              <div>
                <h1 className="text-2xl font-bold text-neutral-100">
                  {activeType} Index
                </h1>
                <p className="text-xs text-neutral-500 mt-1">
                  Viewing all saved instances of your {activeType} object
                  schema.
                </p>
              </div>
              <CreateObjectModal activeType={activeType} />
            </header>

            {/* Your Object Index Grid Layout Cards */}
            {objects && objects.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {objects.map((item) => (
                  <Link
                    key={item.id}
                    href={`/?type=${encodeURIComponent(activeType)}&id=${item.id}`}
                    className="p-4 bg-neutral-900/40 border border-neutral-900/80 rounded-xl hover:border-neutral-800 text-left block transition duration-200 hover:bg-neutral-900/60"
                  >
                    <h3 className="font-semibold text-neutral-200 text-base tracking-tight">
                      {item.title}
                    </h3>

                    {/* Optional: Render subtext info snippet depending on what type it is */}
                    <div className="mt-4 text-xs text-neutral-500 font-mono">
                      {activeType === "Book" && (
                        <span>By {item.properties?.author || "Unknown"}</span>
                      )}
                      {activeType === "Project" && (
                        <span>
                          Status: {item.properties?.status || "Planning"}
                        </span>
                      )}
                      {activeType === "Place" && (
                        <span className="truncate block">
                          {item.properties?.address || "No Address"}
                        </span>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center border border-dashed border-neutral-900 rounded-2xl p-12 text-center my-auto">
                <p className="text-sm text-neutral-500">
                  No {activeType} entities generated inside this ledger network
                  index yet.
                </p>
              </div>
            )}
          </div>
        ) : (
          // STANDBY FALLBACK SPLASH (When no side navigation link is selected)
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
            <h2 className="text-lg font-semibold text-neutral-400">
              Select an Object Schema
            </h2>
            <p className="text-xs text-neutral-600 max-w-xs mt-1">
              Choose a category template from the sidebar layout index to look
              up records.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}

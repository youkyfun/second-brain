"use client";

import React, { useEffect, useState, useRef } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import Link from "@tiptap/extension-link";
import { Table } from "@tiptap/extension-table";
import { TableRow } from "@tiptap/extension-table-row";
import { TableCell } from "@tiptap/extension-table-cell";
import { TableHeader } from "@tiptap/extension-table-header";
import { createClient } from "@/utils/supabase/client";

const COMMAND_ITEMS = [
  {
    label: "Heading 1",
    subtitle: "Big section heading",
    type: "h1",
    shortcut: "#",
  },
  {
    label: "Heading 2",
    subtitle: "Medium section heading",
    type: "h2",
    shortcut: "##",
  },
  {
    label: "Heading 3",
    subtitle: "Small section heading",
    type: "h3",
    shortcut: "###",
  },
  {
    label: "Paragraph",
    subtitle: "Plain regular text block",
    type: "p",
    shortcut: "text",
  },
  {
    label: "Bullet List",
    subtitle: "Create a simple bulleted list",
    type: "bullet",
    shortcut: "*",
  },
  {
    label: "Numbered List",
    subtitle: "Create a list with numbering",
    type: "ordered",
    shortcut: "1.",
  },
  {
    label: "Table Grid",
    subtitle: "Insert a 3x3 layout table structure",
    type: "table",
    shortcut: "grid",
  },
];

interface BlockEditorProps {
  objectId: string;
  initialContent: any;
}

export default function BlockEditor({
  objectId,
  initialContent,
}: BlockEditorProps) {
  const supabase = createClient();
  const [saveStatus, setSaveStatus] = useState("Synced");

  const [mentionMenu, setMentionMenu] = useState<{
    visible: boolean;
    query: string;
    range: { from: number; to: number } | null;
    coords: { top: number; left: number } | null;
  }>({ visible: false, query: "", range: null, coords: null });
  const [slashMenu, setSlashMenu] = useState<{
    visible: boolean;
    query: string;
    range: { from: number; to: number } | null;
    coords: { top: number; left: number } | null;
  }>({ visible: false, query: "", range: null, coords: null });

  // 🚀 New state tracking for the floating delete table utility
  const [tableActionMenu, setTableActionMenu] = useState<{
    visible: boolean;
    coords: { top: number; left: number } | null;
  }>({ visible: false, coords: null });

  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [filteredCommands, setFilteredCommands] = useState(COMMAND_ITEMS);
  const [selectedIndex, setSelectedIndex] = useState(0);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        bulletList: {},
        orderedList: {},
      }),
      Placeholder.configure({
        placeholder:
          "Write your thoughts... Type '/' for formatting options or '@' to link an entity...",
        emptyNodeClass:
          "before:content-[attr(data-placeholder)] before:text-neutral-700 before:float-left before:pointer-events-none before:h-0 font-normal",
      }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          class:
            "bg-emerald-950/50 text-emerald-400 border border-emerald-900/40 px-1.5 py-0.5 rounded font-medium mx-0.5 cursor-pointer hover:bg-emerald-900/60 transition inline-block decoration-none",
        },
      }),
      Table.configure({
        resizable: true,
        HTMLAttributes: {
          class:
            "border-collapse table-fixed w-full my-4 border border-neutral-800 text-sm",
        },
      }),
      TableRow.configure({
        HTMLAttributes: { class: "border-b border-neutral-800" },
      }),
      TableHeader.configure({
        HTMLAttributes: {
          class:
            "border-b border-neutral-800 bg-neutral-900/50 p-2 font-bold text-left text-neutral-300",
        },
      }),
      TableCell.configure({
        HTMLAttributes: {
          class: "border-r border-neutral-800 p-2 text-neutral-400",
        },
      }),
    ],
    content: initialContent || "",
    editorProps: {
      attributes: {
        class:
          "prose prose-invert focus:outline-none max-w-none text-neutral-200 text-base leading-relaxed min-h-[400px]",
      },
      handleKeyDown: (view, event) => {
        const isMentionOpen = mentionMenu.visible && searchResults.length > 0;
        const isSlashOpen = slashMenu.visible && filteredCommands.length > 0;
        const totalItems = mentionMenu.visible
          ? searchResults.length
          : filteredCommands.length;

        if (isMentionOpen || isSlashOpen) {
          if (event.key === "ArrowDown") {
            event.preventDefault();
            setSelectedIndex((prev) => (prev + 1) % Math.max(totalItems, 1));
            return true;
          }
          if (event.key === "ArrowUp") {
            event.preventDefault();
            setSelectedIndex(
              (prev) => (prev - 1 + totalItems) % Math.max(totalItems, 1),
            );
            return true;
          }
          if (event.key === "Enter") {
            event.preventDefault();
            if (mentionMenu.visible && searchResults[selectedIndex]) {
              insertMentionLink(searchResults[selectedIndex]);
            } else if (slashMenu.visible && filteredCommands[selectedIndex]) {
              executeSlashCommand(filteredCommands[selectedIndex].type);
            }
            return true;
          }
          if (event.key === "Escape") {
            event.preventDefault();
            closeAllMenus();
            return true;
          }
        }
        return false;
      },
    },
    onSelectionUpdate: ({ editor }) => {
      const { state } = editor;
      const { selection } = state;
      const { $from } = selection;

      // 🚀 1. TABLE DETECTION TELEMETRY
      // Check if any of our parent node paths match the 'table' extension node type
      const isInsideTable = editor.isActive("table");

      if (isInsideTable) {
        try {
          // Find the active DOM node of the table to pin our floating delete button
          const { view } = editor;
          const state = view.state;
          let nodeBeforeTable = state.selection.$from;

          // Ascend up node depths to find the precise coordinate anchor of the table container
          for (let d = nodeBeforeTable.depth; d > 0; d--) {
            if (nodeBeforeTable.node(d).type.name === "table") {
              const tablePos = nodeBeforeTable.start(d) - 1;
              const tableCoords = view.coordsAtPos(tablePos);
              const editorBounds = view.dom.getBoundingClientRect();

              setTableActionMenu({
                visible: true,
                coords: {
                  top:
                    tableCoords.top -
                    editorBounds.top +
                    view.dom.scrollTop -
                    36, // Floating directly above the top border
                  left: tableCoords.left - editorBounds.left + 4, // Aligned nicely with the left edge
                },
              });
              break;
            }
          }
        } catch (e) {
          setTableActionMenu({ visible: false, coords: null });
        }
      } else {
        setTableActionMenu({ visible: false, coords: null });
      }

      // 2. SLASH & MENTION MENU DETECTION
      const textBefore = $from.parent.textBetween(
        Math.max(0, $from.parentOffset - 10),
        $from.parentOffset,
        undefined,
        "\0",
      );
      const mentionMatch = textBefore.match(/@(\w*)$/);
      const slashMatch = textBefore.match(/\/(\w*)$/);

      if (mentionMatch) {
        setSlashMenu({ visible: false, query: "", range: null, coords: null });
        const query = mentionMatch[1];
        const from = $from.pos - mentionMatch[0].length;
        const to = $from.pos;
        setMentionMenu({
          visible: true,
          query,
          range: { from, to },
          coords: viewToCoordinates(editor, to),
        });
      } else if (slashMatch) {
        setMentionMenu({
          visible: false,
          query: "",
          range: null,
          coords: null,
        });
        const query = slashMatch[1];
        const from = $from.pos - slashMatch[0].length;
        const to = $from.pos;
        setSlashMenu({
          visible: true,
          query,
          range: { from, to },
          coords: viewToCoordinates(editor, to),
        });
      } else {
        setMentionMenu({
          visible: false,
          query: "",
          range: null,
          coords: null,
        });
        setSlashMenu({ visible: false, query: "", range: null, coords: null });
      }
    },
    onUpdate: ({ editor }) => {
      setSaveStatus("Saving...");
      const jsonContent = editor.getJSON();

      const debounceTimeout = setTimeout(async () => {
        await supabase
          .from("objects")
          .update({ blocks_content: jsonContent, updated_at: new Date() })
          .eq("id", objectId);
        setSaveStatus("Synced");
      }, 800);

      return () => clearTimeout(debounceTimeout);
    },
  });

  useEffect(() => {
    if (!slashMenu.visible) return;
    const query = slashMenu.query.toLowerCase();
    const matches = COMMAND_ITEMS.filter(
      (item) =>
        item.label.toLowerCase().includes(query) ||
        item.subtitle.toLowerCase().includes(query),
    );
    setFilteredCommands(matches);
    setSelectedIndex(0);
  }, [slashMenu.query, slashMenu.visible]);

  useEffect(() => {
    if (!mentionMenu.visible) return;
    const searchEntities = async () => {
      let queryBuilder = supabase
        .from("objects")
        .select("id, title, object_types(name)")
        .neq("id", objectId);
      if (mentionMenu.query.trim()) {
        queryBuilder = queryBuilder.ilike("title", `%${mentionMenu.query}%`);
      } else {
        queryBuilder = queryBuilder.order("updated_at", { ascending: false });
      }
      const { data } = await queryBuilder.limit(5);
      setSearchResults(data || []);
      setSelectedIndex(0);
    };
    searchEntities();
  }, [mentionMenu.query, mentionMenu.visible, objectId]);

  const closeAllMenus = () => {
    setMentionMenu({ visible: false, query: "", range: null, coords: null });
    setSlashMenu({ visible: false, query: "", range: null, coords: null });
    setSearchResults([]);
    setFilteredCommands(COMMAND_ITEMS);
  };

  const executeSlashCommand = (type: string) => {
    if (!editor || !slashMenu.range) return;

    editor
      .chain()
      .focus()
      .deleteRange({ from: slashMenu.range.from, to: slashMenu.range.to })
      .run();

    if (type === "h1")
      editor.chain().focus().setNode("heading", { level: 1 }).run();
    else if (type === "h2")
      editor.chain().focus().setNode("heading", { level: 2 }).run();
    else if (type === "h3")
      editor.chain().focus().setNode("heading", { level: 3 }).run();
    else if (type === "p") editor.chain().focus().setNode("paragraph").run();
    else if (type === "bullet") editor.chain().focus().toggleBulletList().run();
    else if (type === "ordered")
      editor.chain().focus().toggleOrderedList().run();
    else if (type === "table")
      editor
        .chain()
        .focus()
        .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
        .run();

    closeAllMenus();
  };

  // 🚀 New function to wipe out the whole active table node structure
  const handleDeleteTable = () => {
    if (!editor) return;
    editor.chain().focus().deleteTable().run();
    setTableActionMenu({ visible: false, coords: null });
  };

  const insertMentionLink = (targetObject: any) => {
    if (!editor || !mentionMenu.range) return;
    const spaceBefore =
      editor.state.doc.textBetween(
        mentionMenu.range.from - 1,
        mentionMenu.range.from,
      ) === " "
        ? ""
        : " ";
    editor
      .chain()
      .focus()
      .deleteRange({ from: mentionMenu.range.from, to: mentionMenu.range.to })
      .insertContent([
        {
          type: "text",
          text: `${spaceBefore}${targetObject.title} `,
          marks: [
            {
              type: "link",
              attrs: {
                href: `/?type=${encodeURIComponent(targetObject.object_types?.name)}&id=${targetObject.id}`,
              },
            },
          ],
        },
        { type: "text", text: " " },
      ])
      .run();
    closeAllMenus();
  };

  const viewToCoordinates = (editorInstance: any, position: number) => {
    try {
      const { view } = editorInstance;
      const start = view.coordsAtPos(position);
      const editorBounds = view.dom.getBoundingClientRect();
      return {
        top: start.top - editorBounds.top + view.dom.scrollTop + 24,
        left: start.left - editorBounds.left,
      };
    } catch (e) {
      return { top: 40, left: 0 };
    }
  };

  return (
    <div className="w-full flex flex-col h-full bg-neutral-950 relative">
      <div className="flex justify-end p-2 border-b border-neutral-900 bg-neutral-950/80 sticky top-0 z-10">
        <span
          className={`text-[10px] font-mono px-2 py-0.5 rounded ${
            saveStatus === "Synced"
              ? "text-neutral-500 bg-neutral-900"
              : "text-amber-400 bg-amber-950/30"
          }`}
        >
          {saveStatus}
        </span>
      </div>

      <div className="flex-1 overflow-y-auto px-12 py-16 max-w-3xl w-full mx-auto relative">
        <EditorContent editor={editor} />

        {/* 🚀 FLOATING CONTEXTUAL TABLE DELETE UTILITY */}
        {tableActionMenu.visible && tableActionMenu.coords && (
          <div
            className="absolute z-40 animate-in fade-in slide-in-from-bottom-1 duration-150"
            style={{
              top: `${tableActionMenu.coords.top}px`,
              left: `${tableActionMenu.coords.left}px`,
            }}
          >
            <button
              type="button"
              onClick={handleDeleteTable}
              className="flex items-center gap-1.5 bg-neutral-900 hover:bg-red-950 text-neutral-400 hover:text-red-400 border border-neutral-800 hover:border-red-900/50 px-2.5 py-1 rounded-lg text-xs font-medium shadow-xl transition-all"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M3 6h18m-2 0v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6m3 0V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2m-6 5v6m4-6v6" />
              </svg>
              Delete Table
            </button>
          </div>
        )}

        {/* SLASH MENU POPOVER */}
        {slashMenu.visible &&
          slashMenu.coords &&
          filteredCommands.length > 0 && (
            <div
              className="absolute z-50 bg-neutral-900 border border-neutral-800 rounded-xl overflow-hidden shadow-2xl p-1 w-64 select-none max-h-72 overflow-y-auto"
              style={{
                top: `${slashMenu.coords.top}px`,
                left: `${slashMenu.coords.left}px`,
              }}
            >
              {filteredCommands.map((item, index) => (
                <button
                  key={item.type}
                  type="button"
                  onClick={() => executeSlashCommand(item.type)}
                  className={`w-full text-left px-3 py-1.5 text-xs rounded-lg flex flex-col transition ${
                    index === selectedIndex
                      ? "bg-emerald-600 text-white"
                      : "text-neutral-300 hover:bg-neutral-800/60"
                  }`}
                >
                  <div className="flex justify-between items-center w-full">
                    <span className="font-semibold">{item.label}</span>
                    <span
                      className={`text-[9px] px-1 rounded font-mono ${index === selectedIndex ? "bg-emerald-700 text-emerald-100" : "bg-neutral-800 text-neutral-500"}`}
                    >
                      {item.shortcut}
                    </span>
                  </div>
                  <span
                    className={`text-[10px] mt-0.5 ${index === selectedIndex ? "text-emerald-200" : "text-neutral-500"}`}
                  >
                    {item.subtitle}
                  </span>
                </button>
              ))}
            </div>
          )}

        {/* MENTIONS POPOVER */}
        {mentionMenu.visible &&
          mentionMenu.coords &&
          searchResults.length > 0 && (
            <div
              className="absolute z-50 bg-neutral-900 border border-neutral-800 rounded-xl overflow-hidden shadow-2xl p-1 w-64 select-none"
              style={{
                top: `${mentionMenu.coords.top}px`,
                left: `${mentionMenu.coords.left}px`,
              }}
            >
              {searchResults.map((item, index) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => insertMentionLink(item)}
                  className={`w-full text-left px-3 py-2 text-xs rounded-lg flex flex-col transition ${
                    index === selectedIndex
                      ? "bg-emerald-600 text-white"
                      : "text-neutral-300 hover:bg-neutral-800/60"
                  }`}
                >
                  <span className="font-semibold truncate">{item.title}</span>
                  <span
                    className={`text-[10px] font-mono mt-0.5 ${index === selectedIndex ? "text-emerald-200" : "text-neutral-500"}`}
                  >
                    {item.object_types?.name || "Object"}
                  </span>
                </button>
              ))}
            </div>
          )}
      </div>
    </div>
  );
}

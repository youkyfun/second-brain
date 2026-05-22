"use client"

import React, { forwardRef, useEffect, useState, useImperativeHandle } from 'react'

export interface MentionListProps {
  items: any[]
  command: (props: { id: string; label: string }) => void
}

export const MentionList = forwardRef((props: MentionListProps, ref) => {
  const [selectedIndex, setSelectedIndex] = useState(0)

  useEffect(() => {
    setSelectedIndex(0)
  }, [props.items])

  useImperativeHandle(ref, () => ({
    onKeyDown: (x: { event: KeyboardEvent }) => {
      if (x.event.key === 'ArrowUp') {
        setSelectedIndex((selectedIndex + props.items.length - 1) % props.items.length)
        return true
      }
      if (x.event.key === 'ArrowDown') {
        setSelectedIndex((selectedIndex + 1) % props.items.length)
        return true
      }
      if (x.event.key === 'Enter') {
        selectItem(selectedIndex)
        return true
      }
      return false
    },
  }))

  const selectItem = (index: number) => {
    const item = props.items[index]
    if (item) {
      props.command({ id: item.id, label: item.title })
    }
  }

  if (props.items.length === 0) {
    return (
      <div className="bg-neutral-900 border border-neutral-800 rounded-lg p-2 text-xs text-neutral-500 shadow-xl">
        No matching entities found
      </div>
    )
  }

  return (
    <div className="bg-neutral-900 border border-neutral-800 rounded-lg overflow-hidden shadow-2xl p-1 w-64 max-h-64 overflow-y-auto select-none">
      {props.items.map((item, index) => (
        <button
          key={item.id}
          onClick={() => selectItem(index)}
          className={`w-full text-left px-3 py-1.5 text-xs rounded-md flex flex-col transition ${
            index === selectedIndex 
              ? 'bg-emerald-600 text-white' 
              : 'text-neutral-300 hover:bg-neutral-800'
          }`}
        >
          <span className="font-medium truncate">{item.title}</span>
          <span className={`text-[10px] font-mono ${index === selectedIndex ? 'text-emerald-200' : 'text-neutral-500'}`}>
            {item.object_types?.name || 'Object'}
          </span>
        </button>
      ))}
    </div>
  )
})

MentionList.displayName = 'MentionList'
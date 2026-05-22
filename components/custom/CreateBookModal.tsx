"use client"

import React, { useState, useEffect } from 'react'
import { createClient } from '@/utils/supabase/client'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

interface CreateObjectModalProps {
  activeType: string;
}

export default function CreateObjectModal({ activeType }: CreateObjectModalProps) {
  const supabase = createClient()
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [title, setTitle] = useState('')

  // Universal Dynamic Properties State Holder
  const [properties, setProperties] = useState<Record<string, any>>({})

  // Reset local states whenever modal closes/opens or activeType transitions
  useEffect(() => {
    setTitle('')
    if (activeType === 'Book') {
      setProperties({ author: '', status: 'To Read', progress_percentage: 0 })
    } else if (activeType === 'Project') {
      setProperties({ status: 'Planning', deadline: '', priority: 'Medium' })
    } else if (activeType === 'Task') {
      setProperties({ status: 'Todo', due_date: '' })
    } else if (activeType === 'Place') {
      setProperties({ address: '', coordinates: '' })
    } else if (activeType === 'Idea') {
      setProperties({ status: 'Draft', category: 'General' })
    } else {
      setProperties({})
    }
  }, [open, activeType])

  const handlePropChange = (key: string, value: any) => {
    setProperties(prev => ({ ...prev, [key]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    setLoading(true)

    try {
      // 1. Fetch the exact metadata layout definition for our active type template
      const { data: typeData } = await supabase
        .from('object_types')
        .select('id')
        .eq('name', activeType)
        .single()

      if (!typeData) throw new Error(`${activeType} schema config missing.`)

      // 2. Fire unified structural insert payload to Supabase
      const { error } = await supabase
        .from('objects')
        .insert({
          title: title.trim(),
          object_type_id: typeData.id,
          blocks_content: [], 
          properties: properties
        })

      if (error) throw error

      setOpen(false)
      window.location.reload() // Flush Next.js cache state instantly
    } catch (err) {
      console.error("❌ Failed to commit entity node:", err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs gap-2 font-medium px-4 shadow-sm">
          <span>+</span> Create New {activeType}
        </Button>
      </DialogTrigger>
      
      <DialogContent className="sm:max-w-[425px] bg-neutral-950 border-neutral-900 text-neutral-100">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle className="text-base font-semibold">New {activeType} Entity</DialogTitle>
            <DialogDescription className="text-xs text-neutral-500">
              Instantiating object entry parameters under unified telemetry logs.
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-4 py-4 my-2">
            {/* Standard Title Field for ALL Object Types */}
            <div className="grid grid-cols-4 items-center gap-4">
              <Label className="text-right text-xs text-neutral-400">Title</Label>
              <Input 
                value={title} 
                onChange={(e) => setTitle(e.target.value)}
                placeholder={`${activeType} identity header...`}
                className="col-span-3 bg-neutral-900 border-neutral-800 text-neutral-200 focus-visible:ring-emerald-500 text-sm"
                required
              />
            </div>

            {/* DYNAMIC RENDER PIPELINE: BOOK FIELDS */}
            {activeType === 'Book' && (
              <>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label className="text-right text-xs text-neutral-400">Author</Label>
                  <Input 
                    value={properties.author || ''} 
                    onChange={(e) => handlePropChange('author', e.target.value)}
                    className="col-span-3 bg-neutral-900 border-neutral-800 text-sm"
                  />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label className="text-right text-xs text-neutral-400">Status</Label>
                  <Select value={properties.status} onValueChange={(val) => handlePropChange('status', val)}>
                    <SelectTrigger className="col-span-3 bg-neutral-900 border-neutral-800 text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-neutral-900 border-neutral-800">
                      <SelectItem value="To Read">To Read</SelectItem>
                      <SelectItem value="Reading">Reading</SelectItem>
                      <SelectItem value="Completed">Completed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </>
            )}

            {/* DYNAMIC RENDER PIPELINE: PROJECT FIELDS */}
            {activeType === 'Project' && (
              <>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label className="text-right text-xs text-neutral-400">Status</Label>
                  <Select value={properties.status} onValueChange={(val) => handlePropChange('status', val)}>
                    <SelectTrigger className="col-span-3 bg-neutral-900 border-neutral-800 text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-neutral-900 border-neutral-800">
                      <SelectItem value="Planning">Planning</SelectItem>
                      <SelectItem value="In Progress">In Progress</SelectItem>
                      <SelectItem value="Paused">Paused</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label className="text-right text-xs text-neutral-400">Deadline</Label>
                  <Input 
                    type="date"
                    value={properties.deadline || ''} 
                    onChange={(e) => handlePropChange('deadline', e.target.value)}
                    className="col-span-3 bg-neutral-900 border-neutral-800 text-sm text-neutral-300"
                  />
                </div>
              </>
            )}

            {/* DYNAMIC RENDER PIPELINE: PLACE FIELDS */}
            {activeType === 'Place' && (
              <>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label className="text-right text-xs text-neutral-400">Address</Label>
                  <Input 
                    value={properties.address || ''} 
                    onChange={(e) => handlePropChange('address', e.target.value)}
                    className="col-span-3 bg-neutral-900 border-neutral-800 text-sm"
                  />
                </div>
              </>
            )}
            
            {/* (You can easily stack conditions here for Task, Idea, and Person models) */}

          </div>
          
          <DialogFooter>
            <Button 
              type="submit" 
              disabled={loading}
              className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs px-4"
            >
              {loading ? 'Creating...' : `Save ${activeType}`}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
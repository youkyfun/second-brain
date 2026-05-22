export interface ObjectType {
  id: string;
  name: string;
  icon: string;
  property_structure: Record<string, 'text' | 'date' | 'number' | 'uuid'>;
}

export interface ObjectEntity {
  id: string;
  object_type_id: string;
  title: string;
  blocks_content: any[];
  properties: Record<string, any>;
  created_at: string;
  updated_at: string;
}
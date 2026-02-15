# Visual Forge: Interaction Guide

I have implemented the **Visual Forge** capabilities, transforming the Relationship Graph into an interactive builder.

## Updates
- **Schema Nodes**:
  - **Inline Renaming**: Double-click the schema name (e.g., "User") to rename it.
  - **Add Field**: Click the "+ Add Field" button on any node to quickly add a new field.
  - **Delete**: Hover over the header to see a trash icon for deletion.
  - **Manage**: Click fields/header to trigger existing management actions.
- **Canvas Interaction**:
  - **Create Schema**: Double-click anywhere on the empty canvas to create a new schema at that position.
  - **Manual Layout**: You can now drag nodes to new positions, and they will stay there (positions are saved).
- **Auto-Layout**:
  - The graph still supports auto-layout via the toolbar button, but respects manual positioning otherwise.

## Verification Steps
1. Double-click on empty space -> A new schema should appear.
2. Double-click the new schema's name -> Rename it.
3. Click "+ Add Field" -> A new field should be added.
4. Drag nodes around -> Refresh the page -> Nodes should stay in place.

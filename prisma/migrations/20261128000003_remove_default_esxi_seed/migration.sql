-- Remove the built-in sample ESXi connection and its dependent inventory.
DELETE FROM "InfrastructureConnection" WHERE "id" = 'conn-esxi-prod-01';

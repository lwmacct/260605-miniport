package server

import (
	"context"
	"fmt"

	"github.com/danielgtaylor/huma/v2"
	"github.com/lwmacct/260630-go-hsr-shared/pkg/module"
	"github.com/uptrace/bun"

	"github.com/lwmacct/260605-miniport/internal/handler"
	"github.com/lwmacct/260605-miniport/internal/infra/dbschema"
	"github.com/lwmacct/260605-miniport/internal/repository"
	"github.com/lwmacct/260605-miniport/internal/service"
)

type PortsvcModule struct {
	value *service.PortsvcService
}

var _ module.Module = (*PortsvcModule)(nil)

func NewPortsvcSpec() module.Spec {
	portsvc := &PortsvcModule{}
	return module.Spec{
		Name:     portsvc.Name(),
		Requires: []string{"github"},
		Schema:   applyPortsvcSchema,
		Build: func(ctx *module.Context) (module.Module, error) {
			store := repository.NewStore(ctx.DB())
			portsvc.value = service.NewPortsvcService(store)
			return portsvc, nil
		},
	}
}

func (m *PortsvcModule) Name() string {
	return "portsvc"
}

func (m *PortsvcModule) Register(api huma.API) {
	handler.RegisterPortsvc(api, handler.Services{
		Portsvc: m.value,
	})
}

func applyPortsvcSchema(ctx context.Context, db *bun.DB) error {
	if err := dbschema.Apply(ctx, db, repository.PortsvcSchema(), repository.PortsvcIndexesSchema()); err != nil {
		return fmt.Errorf("apply portsvc schema: %w", err)
	}
	return nil
}

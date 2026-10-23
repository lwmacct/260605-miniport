package server

import (
	"context"

	"github.com/danielgtaylor/huma/v2"
	"github.com/lwmacct/260630-go-hsr-shared/pkg/module"
	"github.com/uptrace/bun"

	"github.com/lwmacct/260605-miniport/internal/handler"
)

type CoreModule struct{}

var _ module.Module = (*CoreModule)(nil)

func NewCoreSpec() module.Spec {
	core := &CoreModule{}
	return module.Spec{
		Name:   core.Name(),
		Schema: func(context.Context, *bun.DB) error { return nil },
		Build: func(*module.Context) (module.Module, error) {
			return core, nil
		},
	}
}

func (m *CoreModule) Name() string {
	return "core"
}

func (m *CoreModule) Register(api huma.API) {
	handler.RegisterCore(api)
}

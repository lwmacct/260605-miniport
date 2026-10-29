package service

import (
	"testing"

	"github.com/stretchr/testify/require"
)

func TestNormalizeHostRejectsInvalidIP(t *testing.T) {
	_, err := utilNormalizeHost(HostPayload{Name: "host", IP: "192.168.1", Status: "active"})
	require.ErrorIs(t, err, ErrPortsvcBadRequest)
	require.Contains(t, err.Error(), "host IP must be a valid IP address")
}

func TestNormalizeDependencyAssetValidatesContract(t *testing.T) {
	_, err := utilNormalizeDependencyAsset(DependencyAssetPayload{Name: "docs", AssetKind: "unknown"})
	require.ErrorIs(t, err, ErrPortsvcBadRequest)
	require.Contains(t, err.Error(), "asset kind is invalid")

	_, err = utilNormalizeDependencyAsset(DependencyAssetPayload{Name: "docs", URL: "javascript:alert(1)"})
	require.ErrorIs(t, err, ErrPortsvcBadRequest)
	require.Contains(t, err.Error(), "URL scheme must be http or https")

	asset, err := utilNormalizeDependencyAsset(DependencyAssetPayload{
		Name: "docs", URL: "HTTPS://Example.com/docs?query=1",
	})
	require.NoError(t, err)
	require.Equal(t, "https://example.com/docs?query=1", asset.URL)
}

func TestNormalizePortGroupValidatesContract(t *testing.T) {
	_, err := utilNormalizePortGroup(t.Context(), nil, nil, PortGroupPayload{PortPrefix: 1000, RuntimeMode: "dind", Status: "unknown"})
	require.ErrorIs(t, err, ErrPortsvcBadRequest)
	require.Contains(t, err.Error(), "port group status is invalid")

	_, err = utilNormalizePortGroup(t.Context(), nil, nil, PortGroupPayload{PortPrefix: 1000, RuntimeMode: "dind", ServiceIP: "172.20.1"})
	require.ErrorIs(t, err, ErrPortsvcBadRequest)
	require.Contains(t, err.Error(), "service IP must be a valid IP address")
}

func TestNormalizePortSlotValidatesContract(t *testing.T) {
	group := PortGroup{ID: "group-id", PortPrefix: 1000}

	_, err := utilNormalizePortSlot(group, PortSlotPayload{Port: 10000, Name: "api", Kind: "unknown"})
	require.ErrorIs(t, err, ErrPortsvcBadRequest)
	require.Contains(t, err.Error(), "slot kind is invalid")

	_, err = utilNormalizePortSlot(group, PortSlotPayload{Port: 10000, Name: "api", Protocol: "unknown"})
	require.ErrorIs(t, err, ErrPortsvcBadRequest)
	require.Contains(t, err.Error(), "slot protocol is invalid")

	_, err = utilNormalizePortSlot(group, PortSlotPayload{Port: 10000, Name: "api", Status: "unknown"})
	require.ErrorIs(t, err, ErrPortsvcBadRequest)
	require.Contains(t, err.Error(), "slot status is invalid")
}

func TestNormalizePortSlotUsesPortPrefixBounds(t *testing.T) {
	group := PortGroup{ID: "group-id", PortPrefix: 1031}

	slot, err := utilNormalizePortSlot(group, PortSlotPayload{Port: 10310, Name: "api"})
	require.NoError(t, err)
	require.Equal(t, 10310, slot.Port)

	slot, err = utilNormalizePortSlot(group, PortSlotPayload{Port: 10319, Name: "worker"})
	require.NoError(t, err)
	require.Equal(t, 10319, slot.Port)

	_, err = utilNormalizePortSlot(group, PortSlotPayload{Port: 10320, Name: "overflow"})
	require.Error(t, err)
	require.Contains(t, err.Error(), "slot port must be inside the port group")
}

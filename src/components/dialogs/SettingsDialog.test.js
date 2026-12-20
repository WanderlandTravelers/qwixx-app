import React from 'react';
import { render, fireEvent } from '@testing-library/react';
import SettingsDialog from './SettingsDialog';

describe('SettingsDialog', () => {
  it('renders correctly', () => {
    const settings = { is67RuleEnabled: true };
    const { getByText } = render(
      <SettingsDialog open={true} onClose={() => {}} settings={settings} onSettingsChange={() => {}} />
    );
    expect(getByText('Settings')).toBeInTheDocument();
    expect(getByText('Enable "6-7" Rule')).toBeInTheDocument();
  });

  it('reflects the settings prop', () => {
    const settings = { is67RuleEnabled: true };
    const { getByRole } = render(
      <SettingsDialog open={true} onClose={() => {}} settings={settings} onSettingsChange={() => {}} />
    );
    const switchControl = getByRole('checkbox');
    expect(switchControl.checked).toBe(true);
  });

  it('saves the switch only when Save is tapped', () => {
    const settings = { is67RuleEnabled: false };
    const onSettingsChange = jest.fn();
    const { getByRole, getByText } = render(
      <SettingsDialog open={true} onClose={() => {}} settings={settings} onSettingsChange={onSettingsChange} />
    );
    const switchControl = getByRole('checkbox');
    fireEvent.click(switchControl);
    expect(onSettingsChange).not.toHaveBeenCalled();
    fireEvent.click(getByText('Save'));
    expect(onSettingsChange).toHaveBeenCalledWith({ is67RuleEnabled: true });
  });
});

describe('SettingsDialog row colors', () => {
  const baseSettings = {
    is67RuleEnabled: true,
    rowColors: { red: null, yellow: null, green: null, blue: null },
  };

  const renderDialog = (settings, onSettingsChange = jest.fn()) => {
    const utils = render(
      <SettingsDialog open={true} onClose={() => {}} settings={settings} onSettingsChange={onSettingsChange} />
    );
    return { ...utils, onSettingsChange };
  };

  it('shows the default colors', () => {
    const { getByTestId, getByText } = renderDialog(baseSettings);
    expect(getByText('Row colors')).toBeInTheDocument();
    expect(getByTestId('color-hex-red').value).toBe('#d32f2f');
    expect(getByTestId('color-picker-blue').value).toBe('#1976d2');
  });

  it('expands a short hex only when the field is left, then saves', () => {
    const { getByTestId, getByText, onSettingsChange } = renderDialog(baseSettings);
    const field = getByTestId('color-hex-red');
    fireEvent.change(field, { target: { value: 'F0A' } });
    expect(field.value).toBe('F0A');
    fireEvent.blur(field);
    expect(field.value).toBe('#ff00aa');
    fireEvent.click(getByText('Save'));
    expect(onSettingsChange).toHaveBeenCalledWith({
      ...baseSettings,
      rowColors: { ...baseSettings.rowColors, red: '#ff00aa' },
    });
  });

  it('rejects an invalid hex and shows an error', () => {
    const { getByTestId, getByText, onSettingsChange } = renderDialog(baseSettings);
    fireEvent.change(getByTestId('color-hex-green'), { target: { value: '#12345g' } });
    expect(onSettingsChange).not.toHaveBeenCalled();
    expect(getByText('Use #RGB or #RRGGBB')).toBeInTheDocument();
    expect(getByTestId('color-hex-green')).toHaveAttribute('aria-invalid', 'true');
  });

  it('lets you delete characters without rewriting the field', () => {
    const { getByTestId, onSettingsChange } = renderDialog(baseSettings);
    const field = getByTestId('color-hex-red');
    ['#d32f2', '#d32f', '#d32', '#d3', '#d', '#', ''].forEach((value) => {
      fireEvent.change(field, { target: { value } });
      expect(field.value).toBe(value);
    });
    expect(field).not.toHaveAttribute('aria-invalid', 'true');
    expect(onSettingsChange).not.toHaveBeenCalled();
  });

  it('discards changes on Cancel', () => {
    const onClose = jest.fn();
    const onSettingsChange = jest.fn();
    const { getByTestId, getByText } = render(
      <SettingsDialog open={true} onClose={onClose} settings={baseSettings} onSettingsChange={onSettingsChange} />
    );
    fireEvent.change(getByTestId('color-hex-red'), { target: { value: '#000080' } });
    fireEvent.click(getByText('Cancel'));
    expect(onClose).toHaveBeenCalled();
    expect(onSettingsChange).not.toHaveBeenCalled();
  });

  it('applies a color from the native picker on Save', () => {
    const { getByTestId, getByText, onSettingsChange } = renderDialog(baseSettings);
    fireEvent.change(getByTestId('color-picker-yellow'), { target: { value: '#00ff00' } });
    expect(onSettingsChange).not.toHaveBeenCalled();
    fireEvent.click(getByText('Save'));
    expect(onSettingsChange).toHaveBeenCalledWith({
      ...baseSettings,
      rowColors: { ...baseSettings.rowColors, yellow: '#00ff00' },
    });
  });

  it('resets one row and all rows', () => {
    const custom = { ...baseSettings, rowColors: { red: '#111111', yellow: null, green: '#222222', blue: null } };
    const { getByLabelText, getByText, onSettingsChange } = renderDialog(custom);
    fireEvent.click(getByLabelText('Reset Red row color'));
    fireEvent.click(getByText('Save'));
    expect(onSettingsChange).toHaveBeenLastCalledWith({
      ...custom,
      rowColors: { ...custom.rowColors, red: null },
    });
    fireEvent.click(getByText('Reset all colors'));
    fireEvent.click(getByText('Save'));
    expect(onSettingsChange).toHaveBeenLastCalledWith({
      ...custom,
      rowColors: { red: null, yellow: null, green: null, blue: null },
    });
  });

  it('handles settings saved before row colors existed', () => {
    const { getByTestId } = renderDialog({ is67RuleEnabled: true });
    expect(getByTestId('color-hex-yellow').value).toBe('#fbc02d');
  });
});

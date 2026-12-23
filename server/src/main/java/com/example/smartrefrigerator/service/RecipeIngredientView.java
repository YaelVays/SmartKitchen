package com.example.smartrefrigerator.service;

/**
 * Live view of one recipe ingredient compared with the current fridge stock.
 * Computed on the fly (never persisted) every time recipes are returned to the client.
 */
public class RecipeIngredientView {

    private String name;
    private double quantity;
    private String unit;
    /** true when a matching product with quantity greater than zero exists in the fridge */
    private boolean available;
    /** true when the stock covers the needed quantity (or units cannot be compared) */
    private boolean enough;
    private Double inStockQuantity;
    private String inStockUnit;

    public RecipeIngredientView() {
    }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public double getQuantity() { return quantity; }
    public void setQuantity(double quantity) { this.quantity = quantity; }

    public String getUnit() { return unit; }
    public void setUnit(String unit) { this.unit = unit; }

    public boolean isAvailable() { return available; }
    public void setAvailable(boolean available) { this.available = available; }

    public boolean isEnough() { return enough; }
    public void setEnough(boolean enough) { this.enough = enough; }

    public Double getInStockQuantity() { return inStockQuantity; }
    public void setInStockQuantity(Double inStockQuantity) { this.inStockQuantity = inStockQuantity; }

    public String getInStockUnit() { return inStockUnit; }
    public void setInStockUnit(String inStockUnit) { this.inStockUnit = inStockUnit; }
}
